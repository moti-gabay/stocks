"""Stock service facade.

Selects the active provider (mock by default; real providers can plug in
later by implementing the same interface). Keeps per-route caching so we
hit the upstream sparingly.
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
from models.stock import HistoryResponse, IndexQuote, Quote, SearchResult

# To swap providers later, point this import at a different module that
# implements the same async API surface.
from . import mock_provider as _provider


async def search_stocks(query: str, limit: int = 8) -> List[SearchResult]:
    key = f"search:{query.upper()}:{limit}"
    cached = cache_get(search_cache, key)
    if cached is not None:
        return cached
    res = await _provider.search_stocks(query, limit)
    cache_set(search_cache, key, res)
    return res


async def get_quote(symbol: str) -> Optional[Quote]:
    key = f"quote:{symbol.upper()}"
    cached = cache_get(quote_cache, key)
    if cached is not None:
        return cached
    q = await _provider.get_quote(symbol)
    if q is not None:
        cache_set(quote_cache, key, q)
    return q


async def get_history(symbol: str, range_key: str = "1M") -> HistoryResponse:
    key = f"history:{symbol.upper()}:{range_key.upper()}"
    cached = cache_get(history_cache, key)
    if cached is not None:
        return cached
    h = await _provider.get_history(symbol, range_key)
    cache_set(history_cache, key, h)
    return h


async def get_trending() -> dict:
    cached = cache_get(trending_cache, "trending")
    if cached is not None:
        return cached
    t = await _provider.get_trending()
    cache_set(trending_cache, "trending", t)
    return t


async def get_market_overview() -> List[IndexQuote]:
    cached = cache_get(trending_cache, "overview")
    if cached is not None:
        return cached
    o = await _provider.get_market_overview()
    cache_set(trending_cache, "overview", o)
    return o
