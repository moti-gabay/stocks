"""Stock data provider abstraction.

Wraps yfinance and exposes normalised internal models. Switching providers later
means only swapping the implementation here.
"""
from __future__ import annotations

import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from typing import List, Optional, Tuple

import yfinance as yf

from core.cache import (
    cache_get,
    cache_set,
    history_cache,
    quote_cache,
    search_cache,
    trending_cache,
)
from core.logger import get_logger
from models.stock import (
    Candle,
    HistoryResponse,
    IndexQuote,
    Quote,
    SearchResult,
    TrendingItem,
)

logger = get_logger("stock_provider")
_executor = ThreadPoolExecutor(max_workers=8)


def _run(fn, *args, **kwargs):
    """Run blocking yfinance call in a thread to avoid blocking the event loop."""
    loop = asyncio.get_event_loop()
    return loop.run_in_executor(_executor, lambda: fn(*args, **kwargs))


# Curated list used as a fallback for the search index when yfinance lookup fails.
POPULAR_TICKERS: List[Tuple[str, str, str]] = [
    ("AAPL", "Apple Inc.", "NASDAQ"),
    ("MSFT", "Microsoft Corporation", "NASDAQ"),
    ("GOOGL", "Alphabet Inc.", "NASDAQ"),
    ("AMZN", "Amazon.com, Inc.", "NASDAQ"),
    ("META", "Meta Platforms, Inc.", "NASDAQ"),
    ("TSLA", "Tesla, Inc.", "NASDAQ"),
    ("NVDA", "NVIDIA Corporation", "NASDAQ"),
    ("NFLX", "Netflix, Inc.", "NASDAQ"),
    ("AMD", "Advanced Micro Devices, Inc.", "NASDAQ"),
    ("INTC", "Intel Corporation", "NASDAQ"),
    ("BABA", "Alibaba Group Holding Limited", "NYSE"),
    ("ORCL", "Oracle Corporation", "NYSE"),
    ("CRM", "Salesforce, Inc.", "NYSE"),
    ("ADBE", "Adobe Inc.", "NASDAQ"),
    ("PYPL", "PayPal Holdings, Inc.", "NASDAQ"),
    ("UBER", "Uber Technologies, Inc.", "NYSE"),
    ("SHOP", "Shopify Inc.", "NYSE"),
    ("SQ", "Block, Inc.", "NYSE"),
    ("DIS", "The Walt Disney Company", "NYSE"),
    ("KO", "The Coca-Cola Company", "NYSE"),
    ("PEP", "PepsiCo, Inc.", "NASDAQ"),
    ("WMT", "Walmart Inc.", "NYSE"),
    ("JPM", "JPMorgan Chase & Co.", "NYSE"),
    ("BAC", "Bank of America Corporation", "NYSE"),
    ("V", "Visa Inc.", "NYSE"),
    ("MA", "Mastercard Incorporated", "NYSE"),
    ("XOM", "Exxon Mobil Corporation", "NYSE"),
    ("CVX", "Chevron Corporation", "NYSE"),
    ("BA", "The Boeing Company", "NYSE"),
    ("GE", "General Electric Company", "NYSE"),
    ("F", "Ford Motor Company", "NYSE"),
    ("GM", "General Motors Company", "NYSE"),
    ("PFE", "Pfizer Inc.", "NYSE"),
    ("JNJ", "Johnson & Johnson", "NYSE"),
    ("UNH", "UnitedHealth Group Incorporated", "NYSE"),
    ("ABNB", "Airbnb, Inc.", "NASDAQ"),
    ("COIN", "Coinbase Global, Inc.", "NASDAQ"),
    ("PLTR", "Palantir Technologies Inc.", "NYSE"),
    ("SNOW", "Snowflake Inc.", "NYSE"),
    ("DDOG", "Datadog, Inc.", "NASDAQ"),
    ("AVGO", "Broadcom Inc.", "NASDAQ"),
    ("QCOM", "Qualcomm Incorporated", "NASDAQ"),
    ("TSM", "Taiwan Semiconductor Manufacturing", "NYSE"),
    ("ASML", "ASML Holding N.V.", "NASDAQ"),
    ("COST", "Costco Wholesale Corporation", "NASDAQ"),
    ("MCD", "McDonald's Corporation", "NYSE"),
    ("SBUX", "Starbucks Corporation", "NASDAQ"),
    ("NKE", "NIKE, Inc.", "NYSE"),
    ("LMT", "Lockheed Martin Corporation", "NYSE"),
    ("CAT", "Caterpillar Inc.", "NYSE"),
]

INDEX_TICKERS: List[Tuple[str, str]] = [
    ("^GSPC", "S&P 500"),
    ("^IXIC", "NASDAQ Composite"),
    ("^DJI", "Dow Jones"),
    ("^RUT", "Russell 2000"),
]


# ---------------------------------------------------------------------------
# Search
# ---------------------------------------------------------------------------
async def search_stocks(query: str, limit: int = 8) -> List[SearchResult]:
    q = (query or "").strip().upper()
    if not q:
        return []

    cache_key = f"search:{q}:{limit}"
    cached = cache_get(search_cache, cache_key)
    if cached is not None:
        return cached

    results: List[SearchResult] = []

    # 1. yfinance has a Lookup helper that performs a search across markets.
    try:
        def _lookup():
            try:
                lk = yf.Lookup(q)
                df = lk.all
                if df is None or df.empty:
                    return []
                df = df.head(limit)
                items = []
                for sym, row in df.iterrows():
                    items.append(
                        SearchResult(
                            symbol=str(sym),
                            name=str(row.get("shortName") or row.get("longName") or sym),
                            exchange=str(row.get("exchange") or ""),
                            type=str(row.get("quoteType") or ""),
                        )
                    )
                return items
            except Exception as e:
                logger.warning("yf.Lookup failed for %s: %s", q, e)
                return []

        results = await _run(_lookup)
    except Exception as e:
        logger.warning("search upstream failed: %s", e)

    # 2. Fallback to curated list filter
    if not results:
        results = [
            SearchResult(symbol=s, name=n, exchange=ex, type="EQUITY")
            for s, n, ex in POPULAR_TICKERS
            if q in s or q in n.upper()
        ][:limit]

    cache_set(search_cache, cache_key, results)
    return results


# ---------------------------------------------------------------------------
# Quote
# ---------------------------------------------------------------------------
def _safe(v, default=None):
    try:
        if v is None:
            return default
        if isinstance(v, float) and (v != v):  # NaN check
            return default
        return v
    except Exception:
        return default


async def get_quote(symbol: str) -> Optional[Quote]:
    sym = symbol.strip().upper()
    if not sym:
        return None
    cache_key = f"quote:{sym}"
    cached = cache_get(quote_cache, cache_key)
    if cached is not None:
        return cached

    def _fetch():
        try:
            t = yf.Ticker(sym)
            info = t.info or {}
            fast = getattr(t, "fast_info", None)

            price = _safe(info.get("currentPrice")) or _safe(info.get("regularMarketPrice"))
            prev_close = _safe(info.get("previousClose")) or _safe(info.get("regularMarketPreviousClose"))

            if price is None and fast is not None:
                price = _safe(getattr(fast, "last_price", None))
            if prev_close is None and fast is not None:
                prev_close = _safe(getattr(fast, "previous_close", None))

            if price is None or prev_close is None:
                hist = t.history(period="5d")
                if hist is not None and not hist.empty:
                    closes = hist["Close"].dropna().tolist()
                    if len(closes) >= 1 and price is None:
                        price = float(closes[-1])
                    if len(closes) >= 2 and prev_close is None:
                        prev_close = float(closes[-2])

            if price is None:
                return None
            if prev_close is None:
                prev_close = price

            change = float(price) - float(prev_close)
            change_pct = (change / prev_close * 100.0) if prev_close else 0.0

            return Quote(
                symbol=sym,
                name=str(info.get("shortName") or info.get("longName") or sym),
                exchange=_safe(info.get("exchange")),
                currency=_safe(info.get("currency"), "USD"),
                price=float(price),
                change=float(change),
                change_percent=float(change_pct),
                previous_close=float(prev_close),
                open=_safe(info.get("open")),
                day_high=_safe(info.get("dayHigh")),
                day_low=_safe(info.get("dayLow")),
                volume=_safe(info.get("volume") or info.get("regularMarketVolume")),
                market_cap=_safe(info.get("marketCap")),
                pe_ratio=_safe(info.get("trailingPE")),
                eps=_safe(info.get("trailingEps")),
                dividend_yield=_safe(info.get("dividendYield")),
                beta=_safe(info.get("beta")),
                week52_high=_safe(info.get("fiftyTwoWeekHigh")),
                week52_low=_safe(info.get("fiftyTwoWeekLow")),
                sector=_safe(info.get("sector")),
                industry=_safe(info.get("industry")),
                description=_safe(info.get("longBusinessSummary")),
                website=_safe(info.get("website")),
                logo=None,
                updated_at=datetime.utcnow(),
            )
        except Exception as e:
            logger.warning("get_quote(%s) failed: %s", sym, e)
            return None

    quote = await _run(_fetch)
    if quote is not None:
        cache_set(quote_cache, cache_key, quote)
    return quote


async def get_quotes(symbols: List[str]) -> List[Quote]:
    if not symbols:
        return []
    tasks = [get_quote(s) for s in symbols]
    results = await asyncio.gather(*tasks, return_exceptions=False)
    return [q for q in results if q is not None]


# ---------------------------------------------------------------------------
# History
# ---------------------------------------------------------------------------
RANGE_MAP = {
    "1D": ("1d", "5m"),
    "1W": ("5d", "30m"),
    "1M": ("1mo", "1d"),
    "6M": ("6mo", "1d"),
    "1Y": ("1y", "1d"),
    "5Y": ("5y", "1wk"),
    "MAX": ("max", "1mo"),
}


async def get_history(symbol: str, range_key: str = "1M") -> HistoryResponse:
    sym = symbol.strip().upper()
    rk = (range_key or "1M").upper()
    if rk not in RANGE_MAP:
        rk = "1M"
    period, interval = RANGE_MAP[rk]
    cache_key = f"history:{sym}:{rk}"
    cached = cache_get(history_cache, cache_key)
    if cached is not None:
        return cached

    def _fetch():
        try:
            t = yf.Ticker(sym)
            df = t.history(period=period, interval=interval, auto_adjust=False)
            candles: List[Candle] = []
            if df is not None and not df.empty:
                for idx, row in df.iterrows():
                    o = _safe(row.get("Open"))
                    h = _safe(row.get("High"))
                    low = _safe(row.get("Low"))
                    c = _safe(row.get("Close"))
                    v = _safe(row.get("Volume"), 0)
                    if c is None:
                        continue
                    candles.append(
                        Candle(
                            date=idx.isoformat(),
                            open=float(o if o is not None else c),
                            high=float(h if h is not None else c),
                            low=float(low if low is not None else c),
                            close=float(c),
                            volume=int(v or 0),
                        )
                    )
            return HistoryResponse(
                symbol=sym, range=rk, interval=interval, candles=candles
            )
        except Exception as e:
            logger.warning("get_history(%s, %s) failed: %s", sym, rk, e)
            return HistoryResponse(symbol=sym, range=rk, interval=interval, candles=[])

    resp = await _run(_fetch)
    cache_set(history_cache, cache_key, resp)
    return resp


# ---------------------------------------------------------------------------
# Trending / Market overview
# ---------------------------------------------------------------------------
async def get_trending() -> dict:
    cache_key = "trending:default"
    cached = cache_get(trending_cache, cache_key)
    if cached is not None:
        return cached

    quotes = await get_quotes([t[0] for t in POPULAR_TICKERS[:30]])

    # build sparklines for each in parallel (lightweight 1-month daily)
    async def _spark(sym: str) -> List[float]:
        h = await get_history(sym, "1M")
        return [c.close for c in h.candles][-30:]

    sparkline_tasks = {q.symbol: asyncio.create_task(_spark(q.symbol)) for q in quotes}

    items: List[TrendingItem] = []
    for q in quotes:
        spark = await sparkline_tasks[q.symbol]
        items.append(
            TrendingItem(
                symbol=q.symbol,
                name=q.name,
                price=q.price,
                change=q.change,
                change_percent=q.change_percent,
                volume=q.volume,
                sparkline=spark,
            )
        )

    gainers = sorted(items, key=lambda x: x.change_percent, reverse=True)[:6]
    losers = sorted(items, key=lambda x: x.change_percent)[:6]
    active = sorted(items, key=lambda x: (x.volume or 0), reverse=True)[:6]

    payload = {"gainers": gainers, "losers": losers, "active": active}
    cache_set(trending_cache, cache_key, payload)
    return payload


async def get_market_overview() -> List[IndexQuote]:
    cache_key = "overview:indices"
    cached = cache_get(trending_cache, cache_key)
    if cached is not None:
        return cached

    quotes = await get_quotes([s for s, _ in INDEX_TICKERS])

    async def _spark(sym: str) -> List[float]:
        h = await get_history(sym, "1M")
        return [c.close for c in h.candles][-30:]

    name_lookup = dict(INDEX_TICKERS)
    sparkline_tasks = {q.symbol: asyncio.create_task(_spark(q.symbol)) for q in quotes}

    indices: List[IndexQuote] = []
    for q in quotes:
        spark = await sparkline_tasks[q.symbol]
        indices.append(
            IndexQuote(
                symbol=q.symbol,
                name=name_lookup.get(q.symbol, q.name),
                price=q.price,
                change=q.change,
                change_percent=q.change_percent,
                sparkline=spark,
            )
        )
    cache_set(trending_cache, cache_key, indices)
    return indices
