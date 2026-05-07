"""Deterministic mock data provider.

Generates realistic OHLCV candles, quotes, and search results so the demo
works without relying on a rate-limited upstream. All values are derived from
a per-symbol seed so the same symbol always returns the same shape of data.
"""
from __future__ import annotations

import hashlib
import math
import random
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple

from models.stock import (
    Candle,
    HistoryResponse,
    IndexQuote,
    Quote,
    SearchResult,
    TrendingItem,
)

# ---------------------------------------------------------------------------
# Universe — curated list of well-known instruments with metadata.
# ---------------------------------------------------------------------------
UNIVERSE: List[Dict] = [
    {"symbol": "AAPL", "name": "Apple Inc.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Consumer Electronics", "base": 192.50, "vol": 0.018},
    {"symbol": "MSFT", "name": "Microsoft Corporation", "exchange": "NASDAQ", "sector": "Technology", "industry": "Software", "base": 418.20, "vol": 0.014},
    {"symbol": "GOOGL", "name": "Alphabet Inc.", "exchange": "NASDAQ", "sector": "Communication Services", "industry": "Internet Content", "base": 168.40, "vol": 0.017},
    {"symbol": "AMZN", "name": "Amazon.com, Inc.", "exchange": "NASDAQ", "sector": "Consumer Cyclical", "industry": "Internet Retail", "base": 184.10, "vol": 0.020},
    {"symbol": "META", "name": "Meta Platforms, Inc.", "exchange": "NASDAQ", "sector": "Communication Services", "industry": "Internet Content", "base": 502.30, "vol": 0.022},
    {"symbol": "TSLA", "name": "Tesla, Inc.", "exchange": "NASDAQ", "sector": "Consumer Cyclical", "industry": "Auto Manufacturers", "base": 248.70, "vol": 0.038},
    {"symbol": "NVDA", "name": "NVIDIA Corporation", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 928.40, "vol": 0.030},
    {"symbol": "NFLX", "name": "Netflix, Inc.", "exchange": "NASDAQ", "sector": "Communication Services", "industry": "Entertainment", "base": 642.10, "vol": 0.022},
    {"symbol": "AMD", "name": "Advanced Micro Devices, Inc.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 168.90, "vol": 0.028},
    {"symbol": "INTC", "name": "Intel Corporation", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 31.20, "vol": 0.025},
    {"symbol": "BABA", "name": "Alibaba Group Holding Limited", "exchange": "NYSE", "sector": "Consumer Cyclical", "industry": "Internet Retail", "base": 78.50, "vol": 0.026},
    {"symbol": "ORCL", "name": "Oracle Corporation", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 138.60, "vol": 0.016},
    {"symbol": "CRM", "name": "Salesforce, Inc.", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 282.40, "vol": 0.019},
    {"symbol": "ADBE", "name": "Adobe Inc.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Software", "base": 524.80, "vol": 0.018},
    {"symbol": "PYPL", "name": "PayPal Holdings, Inc.", "exchange": "NASDAQ", "sector": "Financial Services", "industry": "Credit Services", "base": 64.20, "vol": 0.020},
    {"symbol": "UBER", "name": "Uber Technologies, Inc.", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 71.30, "vol": 0.024},
    {"symbol": "SHOP", "name": "Shopify Inc.", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 78.40, "vol": 0.030},
    {"symbol": "SQ", "name": "Block, Inc.", "exchange": "NYSE", "sector": "Financial Services", "industry": "Credit Services", "base": 84.20, "vol": 0.028},
    {"symbol": "DIS", "name": "The Walt Disney Company", "exchange": "NYSE", "sector": "Communication Services", "industry": "Entertainment", "base": 102.60, "vol": 0.018},
    {"symbol": "KO", "name": "The Coca-Cola Company", "exchange": "NYSE", "sector": "Consumer Defensive", "industry": "Beverages", "base": 62.40, "vol": 0.011},
    {"symbol": "PEP", "name": "PepsiCo, Inc.", "exchange": "NASDAQ", "sector": "Consumer Defensive", "industry": "Beverages", "base": 168.30, "vol": 0.012},
    {"symbol": "WMT", "name": "Walmart Inc.", "exchange": "NYSE", "sector": "Consumer Defensive", "industry": "Discount Stores", "base": 70.80, "vol": 0.013},
    {"symbol": "JPM", "name": "JPMorgan Chase & Co.", "exchange": "NYSE", "sector": "Financial Services", "industry": "Banks", "base": 198.40, "vol": 0.015},
    {"symbol": "BAC", "name": "Bank of America Corporation", "exchange": "NYSE", "sector": "Financial Services", "industry": "Banks", "base": 38.60, "vol": 0.018},
    {"symbol": "V", "name": "Visa Inc.", "exchange": "NYSE", "sector": "Financial Services", "industry": "Credit Services", "base": 274.20, "vol": 0.013},
    {"symbol": "MA", "name": "Mastercard Incorporated", "exchange": "NYSE", "sector": "Financial Services", "industry": "Credit Services", "base": 458.10, "vol": 0.013},
    {"symbol": "XOM", "name": "Exxon Mobil Corporation", "exchange": "NYSE", "sector": "Energy", "industry": "Oil & Gas", "base": 114.20, "vol": 0.015},
    {"symbol": "CVX", "name": "Chevron Corporation", "exchange": "NYSE", "sector": "Energy", "industry": "Oil & Gas", "base": 156.40, "vol": 0.014},
    {"symbol": "BA", "name": "The Boeing Company", "exchange": "NYSE", "sector": "Industrials", "industry": "Aerospace", "base": 178.90, "vol": 0.024},
    {"symbol": "GE", "name": "General Electric Company", "exchange": "NYSE", "sector": "Industrials", "industry": "Conglomerates", "base": 162.80, "vol": 0.018},
    {"symbol": "F", "name": "Ford Motor Company", "exchange": "NYSE", "sector": "Consumer Cyclical", "industry": "Auto Manufacturers", "base": 12.40, "vol": 0.022},
    {"symbol": "GM", "name": "General Motors Company", "exchange": "NYSE", "sector": "Consumer Cyclical", "industry": "Auto Manufacturers", "base": 46.20, "vol": 0.022},
    {"symbol": "PFE", "name": "Pfizer Inc.", "exchange": "NYSE", "sector": "Healthcare", "industry": "Pharmaceuticals", "base": 28.40, "vol": 0.014},
    {"symbol": "JNJ", "name": "Johnson & Johnson", "exchange": "NYSE", "sector": "Healthcare", "industry": "Pharmaceuticals", "base": 154.30, "vol": 0.011},
    {"symbol": "UNH", "name": "UnitedHealth Group Incorporated", "exchange": "NYSE", "sector": "Healthcare", "industry": "Insurance", "base": 524.10, "vol": 0.014},
    {"symbol": "ABNB", "name": "Airbnb, Inc.", "exchange": "NASDAQ", "sector": "Consumer Cyclical", "industry": "Travel Services", "base": 152.30, "vol": 0.022},
    {"symbol": "COIN", "name": "Coinbase Global, Inc.", "exchange": "NASDAQ", "sector": "Financial Services", "industry": "Capital Markets", "base": 232.40, "vol": 0.045},
    {"symbol": "PLTR", "name": "Palantir Technologies Inc.", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 28.40, "vol": 0.034},
    {"symbol": "SNOW", "name": "Snowflake Inc.", "exchange": "NYSE", "sector": "Technology", "industry": "Software", "base": 142.80, "vol": 0.026},
    {"symbol": "DDOG", "name": "Datadog, Inc.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Software", "base": 124.20, "vol": 0.024},
    {"symbol": "AVGO", "name": "Broadcom Inc.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 1342.80, "vol": 0.021},
    {"symbol": "QCOM", "name": "Qualcomm Incorporated", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 178.40, "vol": 0.020},
    {"symbol": "TSM", "name": "Taiwan Semiconductor Manufacturing", "exchange": "NYSE", "sector": "Technology", "industry": "Semiconductors", "base": 168.20, "vol": 0.022},
    {"symbol": "ASML", "name": "ASML Holding N.V.", "exchange": "NASDAQ", "sector": "Technology", "industry": "Semiconductors", "base": 982.10, "vol": 0.024},
    {"symbol": "COST", "name": "Costco Wholesale Corporation", "exchange": "NASDAQ", "sector": "Consumer Defensive", "industry": "Discount Stores", "base": 824.60, "vol": 0.011},
    {"symbol": "MCD", "name": "McDonald's Corporation", "exchange": "NYSE", "sector": "Consumer Cyclical", "industry": "Restaurants", "base": 268.40, "vol": 0.012},
    {"symbol": "SBUX", "name": "Starbucks Corporation", "exchange": "NASDAQ", "sector": "Consumer Cyclical", "industry": "Restaurants", "base": 78.50, "vol": 0.018},
    {"symbol": "NKE", "name": "NIKE, Inc.", "exchange": "NYSE", "sector": "Consumer Cyclical", "industry": "Footwear", "base": 78.40, "vol": 0.018},
    {"symbol": "LMT", "name": "Lockheed Martin Corporation", "exchange": "NYSE", "sector": "Industrials", "industry": "Aerospace", "base": 462.10, "vol": 0.013},
    {"symbol": "CAT", "name": "Caterpillar Inc.", "exchange": "NYSE", "sector": "Industrials", "industry": "Farm & Heavy Construction", "base": 348.20, "vol": 0.016},
]

INDICES: List[Dict] = [
    {"symbol": "^GSPC", "name": "S&P 500", "base": 5246.80, "vol": 0.008},
    {"symbol": "^IXIC", "name": "NASDAQ Composite", "base": 16480.20, "vol": 0.010},
    {"symbol": "^DJI", "name": "Dow Jones Industrial", "base": 39312.40, "vol": 0.007},
    {"symbol": "^RUT", "name": "Russell 2000", "base": 2056.30, "vol": 0.012},
]

ALL_BY_SYMBOL: Dict[str, Dict] = {**{u["symbol"]: u for u in UNIVERSE}, **{i["symbol"]: i for i in INDICES}}

DESCRIPTIONS = {
    "Technology": "is a global technology leader designing innovative products and platforms across consumer and enterprise segments.",
    "Financial Services": "provides comprehensive financial products and services to consumers, businesses, and institutions worldwide.",
    "Healthcare": "develops, manufactures, and markets healthcare products and pharmaceuticals across multiple therapeutic areas.",
    "Consumer Cyclical": "operates a diversified portfolio of consumer-facing brands and retail experiences.",
    "Consumer Defensive": "produces and distributes essential consumer goods through global supply chains.",
    "Communication Services": "delivers digital media, content, and communication services to billions of users.",
    "Energy": "explores, produces, refines, and distributes energy resources across global markets.",
    "Industrials": "designs and manufactures industrial equipment, machinery, and infrastructure components.",
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _seed(symbol: str) -> int:
    return int(hashlib.md5(symbol.encode("utf-8")).hexdigest()[:8], 16)


def _meta(symbol: str) -> Dict:
    sym = symbol.upper()
    if sym in ALL_BY_SYMBOL:
        return ALL_BY_SYMBOL[sym]
    s = _seed(sym)
    rng = random.Random(s)
    return {
        "symbol": sym,
        "name": f"{sym} Holdings, Inc.",
        "exchange": rng.choice(["NASDAQ", "NYSE"]),
        "sector": rng.choice(list(DESCRIPTIONS.keys())),
        "industry": "Diversified",
        "base": round(rng.uniform(15, 350), 2),
        "vol": round(rng.uniform(0.012, 0.030), 4),
    }


def _gen_candles(symbol: str, num: int, step_days: float, intraday: bool = False) -> List[Tuple[datetime, float, float, float, float, int]]:
    """Generate OHLCV candles using a seeded random walk so values are stable."""
    meta = _meta(symbol)
    rng = random.Random(_seed(symbol))
    base = float(meta["base"])
    vol = float(meta["vol"])

    # Target end price equal to base (so quote.price stays consistent)
    end_price = base
    # Walk backwards from end_price using inverse drift and noise
    closes_rev = [end_price]
    drift = rng.uniform(-0.0005, 0.0008)  # mild upward bias
    for _ in range(num - 1):
        shock = rng.gauss(0, vol)
        prev = closes_rev[-1] / max(1e-6, (1.0 + drift + shock))
        # clamp to avoid runaway
        prev = max(prev, base * 0.35)
        prev = min(prev, base * 2.4)
        closes_rev.append(prev)
    closes = list(reversed(closes_rev))

    # Build candles around closes
    candles: List[Tuple[datetime, float, float, float, float, int]] = []
    now = datetime.utcnow().replace(second=0, microsecond=0)
    if not intraday:
        now = now.replace(hour=20, minute=0)
    prev_close = closes[0] * (1 - rng.uniform(0, vol))
    avg_volume = int(meta.get("base", 100) * 1_000_000 / max(1, meta.get("base", 100))) * 1_000_000
    for i, c in enumerate(closes):
        idx = num - 1 - i
        if intraday:
            ts = now - timedelta(minutes=int(step_days * 24 * 60) * idx)
        else:
            ts = now - timedelta(days=step_days * idx)
        o = prev_close * (1 + rng.uniform(-vol * 0.4, vol * 0.4))
        wick_up = abs(rng.gauss(0, vol * 0.6))
        wick_down = abs(rng.gauss(0, vol * 0.6))
        h = max(o, c) * (1 + wick_up)
        low = min(o, c) * (1 - wick_down)
        v = int(abs(rng.gauss(avg_volume, avg_volume * 0.3)))
        candles.append((ts, o, h, low, c, v))
        prev_close = c
    return candles


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------
async def search_stocks(query: str, limit: int = 8) -> List[SearchResult]:
    q = (query or "").strip().upper()
    if not q:
        # return a few popular ones for empty query
        return [
            SearchResult(symbol=u["symbol"], name=u["name"], exchange=u["exchange"], type="EQUITY")
            for u in UNIVERSE[:limit]
        ]
    matches = [
        u for u in UNIVERSE
        if q in u["symbol"] or q in u["name"].upper()
    ][:limit]
    if not matches:
        # synth result so unknown tickers still resolve
        m = _meta(q)
        matches = [m]
    return [
        SearchResult(symbol=m["symbol"], name=m["name"], exchange=m.get("exchange", "NYSE"), type="EQUITY")
        for m in matches
    ]


async def get_quote(symbol: str) -> Optional[Quote]:
    sym = symbol.strip().upper()
    if not sym:
        return None
    meta = _meta(sym)
    rng = random.Random(_seed(sym) ^ 0xA1B2)
    price = float(meta["base"])
    # daily change derived from a small recent walk
    pct = rng.gauss(0, float(meta["vol"]) * 0.7) * 100  # in %
    change = price * pct / 100.0
    prev_close = price - change

    # Build 1Y candles to derive 52w high/low and sparkline
    candles = _gen_candles(sym, 252, 1.0)
    closes = [c[4] for c in candles]
    highs = [c[2] for c in candles]
    lows = [c[3] for c in candles]

    is_index = sym.startswith("^")
    market_cap = None if is_index else int(price * rng.randint(120_000_000, 16_000_000_000) / 100) * 100
    pe = None if is_index else round(rng.uniform(12, 48), 2)
    eps = None if is_index else round(price / max(pe, 1), 2)
    div = None if is_index else round(rng.uniform(0, 0.04), 4)
    beta = None if is_index else round(rng.uniform(0.6, 1.8), 2)

    desc_template = DESCRIPTIONS.get(meta.get("sector", ""), "operates across multiple business segments globally.")
    description = f"{meta['name']} {desc_template}"

    return Quote(
        symbol=sym,
        name=meta["name"],
        exchange=meta.get("exchange"),
        currency="USD",
        price=round(price, 2),
        change=round(change, 2),
        change_percent=round(pct, 2),
        previous_close=round(prev_close, 2),
        open=round(prev_close * (1 + rng.gauss(0, meta["vol"] * 0.3)), 2),
        day_high=round(max(price, prev_close) * (1 + abs(rng.gauss(0, meta["vol"] * 0.3))), 2),
        day_low=round(min(price, prev_close) * (1 - abs(rng.gauss(0, meta["vol"] * 0.3))), 2),
        volume=int(abs(rng.gauss(80_000_000, 40_000_000))),
        market_cap=market_cap,
        pe_ratio=pe,
        eps=eps,
        dividend_yield=div,
        beta=beta,
        week52_high=round(max(highs), 2),
        week52_low=round(min(lows), 2),
        sector=meta.get("sector"),
        industry=meta.get("industry"),
        description=description,
        website=f"https://www.{sym.lower()}.com",
        logo=None,
        updated_at=datetime.utcnow(),
    )


RANGE_CONFIG: Dict[str, Tuple[int, float, bool, str]] = {
    # range -> (num_candles, step_in_days, intraday?, interval_label)
    "1D": (78, 5 / (60 * 24), True, "5m"),
    "1W": (56, 30 / (60 * 24), True, "30m"),
    "1M": (22, 1.0, False, "1d"),
    "6M": (130, 1.0, False, "1d"),
    "1Y": (252, 1.0, False, "1d"),
    "5Y": (260, 7.0, False, "1wk"),
}


async def get_history(symbol: str, range_key: str = "1M") -> HistoryResponse:
    sym = symbol.strip().upper()
    rk = (range_key or "1M").upper()
    if rk not in RANGE_CONFIG:
        rk = "1M"
    n, step, intraday, interval = RANGE_CONFIG[rk]
    raw = _gen_candles(sym, n, step, intraday=intraday)
    candles = [
        Candle(
            date=ts.isoformat(),
            open=round(o, 2),
            high=round(h, 2),
            low=round(l, 2),
            close=round(c, 2),
            volume=int(v),
        )
        for ts, o, h, l, c, v in raw
    ]
    return HistoryResponse(symbol=sym, range=rk, interval=interval, candles=candles)


async def get_trending() -> Dict[str, List[TrendingItem]]:
    items: List[TrendingItem] = []
    for u in UNIVERSE:
        q = await get_quote(u["symbol"])
        if q is None:
            continue
        # short sparkline from 1M
        h = await get_history(u["symbol"], "1M")
        items.append(
            TrendingItem(
                symbol=q.symbol,
                name=q.name,
                price=q.price,
                change=q.change,
                change_percent=q.change_percent,
                volume=q.volume,
                sparkline=[round(c.close, 2) for c in h.candles],
            )
        )
    gainers = sorted(items, key=lambda x: x.change_percent, reverse=True)[:6]
    losers = sorted(items, key=lambda x: x.change_percent)[:6]
    active = sorted(items, key=lambda x: (x.volume or 0), reverse=True)[:6]
    return {"gainers": gainers, "losers": losers, "active": active}


async def get_market_overview() -> List[IndexQuote]:
    out: List[IndexQuote] = []
    for idx in INDICES:
        q = await get_quote(idx["symbol"])
        if q is None:
            continue
        h = await get_history(idx["symbol"], "1M")
        out.append(
            IndexQuote(
                symbol=q.symbol,
                name=idx["name"],
                price=q.price,
                change=q.change,
                change_percent=q.change_percent,
                sparkline=[round(c.close, 2) for c in h.candles],
            )
        )
    return out
