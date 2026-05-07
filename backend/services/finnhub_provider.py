"""Finnhub stock data provider.

Implements the same async interface as `mock_provider.py` so it can be plugged
into `stock_service.py` interchangeably. If the API key is missing or the API
errors out, callers should fall back to the mock provider.
"""
from __future__ import annotations

import asyncio
import os
import time
from collections import deque
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple

import httpx
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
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
from .mock_provider import UNIVERSE, INDICES

logger = get_logger("finnhub_provider")

BASE_URL = "https://finnhub.io/api/v1"


def _api_key() -> str:
    return (os.environ.get("FINNHUB_API_KEY") or "").strip()


def is_enabled() -> bool:
    """True if a usable Finnhub API key has been provided."""
    return bool(_api_key())


class _Throttle:
    """Simple in-process sliding-window throttle to stay under free-tier limits."""

    def __init__(self, max_calls: int = 55, window_s: float = 60.0):
        self.max_calls = max_calls
        self.window = window_s
        self._stamps: deque[float] = deque()
        self._lock = asyncio.Lock()

    async def acquire(self) -> None:
        async with self._lock:
            now = time.monotonic()
            while self._stamps and now - self._stamps[0] > self.window:
                self._stamps.popleft()
            if len(self._stamps) >= self.max_calls:
                wait = self.window - (now - self._stamps[0]) + 0.05
                logger.info("Finnhub throttle waiting %.2fs", wait)
                await asyncio.sleep(max(0.0, wait))
            self._stamps.append(time.monotonic())


_throttle = _Throttle()


class FinnhubError(Exception):
    pass


class FinnhubRateLimitError(FinnhubError):
    pass


@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=1, max=8),
    retry=retry_if_exception_type((httpx.TimeoutException, FinnhubRateLimitError)),
    reraise=True,
)
async def _request(endpoint: str, params: Optional[Dict] = None) -> Dict:
    key = _api_key()
    if not key:
        raise FinnhubError("FINNHUB_API_KEY not configured")
    await _throttle.acquire()
    headers = {"X-Finnhub-Token": key, "User-Agent": "StockWise/1.0"}
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            r = await client.get(f"{BASE_URL}{endpoint}", params=params or {}, headers=headers)
        except httpx.TimeoutException:
            logger.warning("Finnhub timeout: %s %s", endpoint, params)
            raise
        if r.status_code == 429:
            logger.warning("Finnhub 429 on %s — backing off", endpoint)
            raise FinnhubRateLimitError("rate limited")
        if r.status_code in (401, 403):
            raise FinnhubError(f"Finnhub auth failed: {r.status_code}")
        if r.status_code >= 500:
            raise FinnhubRateLimitError(f"server {r.status_code}")
        r.raise_for_status()
        return r.json()


# ---------------------------------------------------------------------------
# Symbol meta lookup using bundled UNIVERSE so we always have human-readable name.
# ---------------------------------------------------------------------------
_META: Dict[str, Dict] = {u["symbol"]: u for u in UNIVERSE}
_INDEX_LOOKUP: Dict[str, str] = {i["symbol"]: i["name"] for i in INDICES}


# ---------------------------------------------------------------------------
# Public API — matches mock_provider surface
# ---------------------------------------------------------------------------
async def search_stocks(query: str, limit: int = 8) -> List[SearchResult]:
    q = (query or "").strip()
    if not q:
        # Return popular ones for empty query
        return [
            SearchResult(symbol=u["symbol"], name=u["name"], exchange=u["exchange"], type="EQUITY")
            for u in UNIVERSE[:limit]
        ]
    try:
        data = await _request("/search", params={"q": q})
    except FinnhubError as e:
        logger.info("Finnhub search failed (%s) — caller should fall back", e)
        raise
    out: List[SearchResult] = []
    for item in (data.get("result") or [])[:limit]:
        sym = item.get("symbol") or item.get("displaySymbol")
        if not sym:
            continue
        out.append(
            SearchResult(
                symbol=sym,
                name=item.get("description") or sym,
                exchange=None,
                type=item.get("type") or "EQUITY",
            )
        )
    return out


async def get_quote(symbol: str) -> Optional[Quote]:
    sym = symbol.strip().upper()
    if not sym:
        return None
    try:
        # /quote and /stock/profile2 in parallel
        quote_task = _request("/quote", params={"symbol": sym})
        if sym.startswith("^"):
            profile_task = asyncio.create_task(asyncio.sleep(0, result={}))
        else:
            profile_task = _request("/stock/profile2", params={"symbol": sym})
        q, prof = await asyncio.gather(quote_task, profile_task, return_exceptions=False)
    except FinnhubError as e:
        logger.info("Finnhub quote failed for %s: %s", sym, e)
        raise

    price = q.get("c")
    if price is None or price == 0:
        return None
    prev_close = q.get("pc") or price
    change = q.get("d") if q.get("d") is not None else (price - prev_close)
    change_pct = q.get("dp") if q.get("dp") is not None else (change / prev_close * 100 if prev_close else 0)

    name = (
        (prof or {}).get("name")
        or _META.get(sym, {}).get("name")
        or _INDEX_LOOKUP.get(sym)
        or sym
    )
    exchange = (prof or {}).get("exchange") or _META.get(sym, {}).get("exchange")

    return Quote(
        symbol=sym,
        name=name,
        exchange=exchange,
        currency=(prof or {}).get("currency") or "USD",
        price=float(price),
        change=float(change),
        change_percent=float(change_pct),
        previous_close=float(prev_close),
        open=float(q.get("o") or prev_close),
        day_high=float(q.get("h") or price),
        day_low=float(q.get("l") or price),
        volume=int(q.get("v") or 0) or None,
        market_cap=int((prof or {}).get("marketCapitalization", 0) * 1_000_000) or None,
        pe_ratio=None,
        eps=None,
        dividend_yield=None,
        beta=None,
        week52_high=None,
        week52_low=None,
        sector=(prof or {}).get("finnhubIndustry") or _META.get(sym, {}).get("sector"),
        industry=(prof or {}).get("finnhubIndustry") or _META.get(sym, {}).get("industry"),
        description=None,
        website=(prof or {}).get("weburl"),
        logo=(prof or {}).get("logo"),
        updated_at=datetime.utcnow(),
    )


# Map our timeframes to Finnhub resolution + lookback days.
_RANGE_TO_FINNHUB: Dict[str, Tuple[str, int]] = {
    "1D": ("5", 1),
    "1W": ("30", 7),
    "1M": ("D", 31),
    "6M": ("D", 186),
    "1Y": ("D", 366),
    "5Y": ("W", 365 * 5),
}


async def get_history(symbol: str, range_key: str = "1M") -> HistoryResponse:
    sym = symbol.strip().upper()
    rk = (range_key or "1M").upper()
    res, days = _RANGE_TO_FINNHUB.get(rk, ("D", 31))
    to_ts = int(datetime.utcnow().timestamp())
    from_ts = int((datetime.utcnow() - timedelta(days=days)).timestamp())
    try:
        data = await _request(
            "/stock/candle",
            params={"symbol": sym, "resolution": res, "from": from_ts, "to": to_ts},
        )
    except FinnhubError as e:
        logger.info("Finnhub history failed for %s/%s: %s", sym, rk, e)
        raise
    if data.get("s") != "ok":
        return HistoryResponse(symbol=sym, range=rk, interval=res, candles=[])
    candles: List[Candle] = []
    times = data.get("t") or []
    opens = data.get("o") or []
    highs = data.get("h") or []
    lows = data.get("l") or []
    closes = data.get("c") or []
    vols = data.get("v") or []
    n = min(len(times), len(opens), len(highs), len(lows), len(closes))
    for i in range(n):
        candles.append(
            Candle(
                date=datetime.utcfromtimestamp(times[i]).isoformat(),
                open=float(opens[i]),
                high=float(highs[i]),
                low=float(lows[i]),
                close=float(closes[i]),
                volume=int(vols[i] if i < len(vols) else 0),
            )
        )
    return HistoryResponse(symbol=sym, range=rk, interval=res, candles=candles)


async def get_trending() -> Dict[str, List[TrendingItem]]:
    """Build trending lists by quoting the bundled popular universe.

    Finnhub's free tier doesn't expose a trending endpoint, so we batch quotes.
    """
    syms = [u["symbol"] for u in UNIVERSE[:24]]
    quotes = await asyncio.gather(
        *[get_quote(s) for s in syms], return_exceptions=True
    )
    items: List[TrendingItem] = []
    for q in quotes:
        if isinstance(q, Quote):
            items.append(
                TrendingItem(
                    symbol=q.symbol,
                    name=q.name,
                    price=q.price,
                    change=q.change,
                    change_percent=q.change_percent,
                    volume=q.volume,
                    sparkline=[],
                )
            )
    if not items:
        raise FinnhubError("no quotes available for trending")
    gainers = sorted(items, key=lambda x: x.change_percent, reverse=True)[:6]
    losers = sorted(items, key=lambda x: x.change_percent)[:6]
    active = sorted(items, key=lambda x: (x.volume or 0), reverse=True)[:6]
    return {"gainers": gainers, "losers": losers, "active": active}


async def get_market_overview() -> List[IndexQuote]:
    out: List[IndexQuote] = []
    for sym, name in [(i["symbol"], i["name"]) for i in INDICES]:
        try:
            q = await get_quote(sym)
        except Exception:
            q = None
        if q is None:
            continue
        out.append(
            IndexQuote(
                symbol=q.symbol,
                name=name,
                price=q.price,
                change=q.change,
                change_percent=q.change_percent,
                sparkline=[],
            )
        )
    if not out:
        raise FinnhubError("no index quotes available")
    return out
