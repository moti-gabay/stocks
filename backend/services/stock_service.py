"""Stock service facade.

Routing strategy:
- If FINNHUB_API_KEY is set, attempt Finnhub first.
- On any provider error or empty result, transparently fall back to the
  deterministic mock provider so the app keeps functioning.
- All results are TTL-cached.
"""
from __future__ import annotations

from typing import List, Optional

from core.cache import (
    cache_get,
    cache_set,
    history_cache,
    quote_cache,
    search_cache,
    trending_cache,
)
from core.logger import get_logger
from models.stock import HistoryResponse, IndexQuote, Quote, SearchResult

from . import finnhub_provider, mock_provider

logger = get_logger("stock_service")


def _primary():
    return finnhub_provider if finnhub_provider.is_enabled() else None


async def _try(primary_fn, fallback_fn, *args, **kwargs):
    primary = _primary()
    if primary is not None:
        try:
            return await primary_fn(*args, **kwargs)
        except Exception as e:
            logger.info("Falling back to mock for %s: %s", primary_fn.__name__, e)
    return await fallback_fn(*args, **kwargs)


async def search_stocks(query: str, limit: int = 8) -> List[SearchResult]:
    key = f"search:{query.upper()}:{limit}"
    cached = cache_get(search_cache, key)
    if cached is not None:
        return cached
    res = await _try(
        finnhub_provider.search_stocks,
        mock_provider.search_stocks,
        query,
        limit,
    )
    if res:
        cache_set(search_cache, key, res)
    return res


async def get_quote(symbol: str) -> Optional[Quote]:
    key = f"quote:{symbol.upper()}"
    cached = cache_get(quote_cache, key)
    if cached is not None:
        return cached
    q = await _try(finnhub_provider.get_quote, mock_provider.get_quote, symbol)
    if q is None:
        # ensure mock fallback even on null
        q = await mock_provider.get_quote(symbol)
    if q is not None:
        cache_set(quote_cache, key, q)
    return q


async def get_history(symbol: str, range_key: str = "1M") -> HistoryResponse:
    key = f"history:{symbol.upper()}:{range_key.upper()}"
    cached = cache_get(history_cache, key)
    if cached is not None:
        return cached
    h = await _try(
        finnhub_provider.get_history,
        mock_provider.get_history,
        symbol,
        range_key,
    )
    if not h or not h.candles:
        # Always provide non-empty data via mock when upstream returns empty
        h = await mock_provider.get_history(symbol, range_key)
    cache_set(history_cache, key, h)
    return h


async def get_trending() -> dict:
    cached = cache_get(trending_cache, "trending")
    if cached is not None:
        return cached
    t = await _try(finnhub_provider.get_trending, mock_provider.get_trending)
    cache_set(trending_cache, "trending", t)
    return t


async def get_market_overview() -> List[IndexQuote]:
    cached = cache_get(trending_cache, "overview")
    if cached is not None:
        return cached
    o = await _try(
        finnhub_provider.get_market_overview, mock_provider.get_market_overview
    )
    cache_set(trending_cache, "overview", o)
    return o
