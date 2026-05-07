"""Simple in-memory TTL cache used by stock services to reduce upstream calls."""
from __future__ import annotations

from typing import Any, Optional

from cachetools import TTLCache

from .config import get_settings

_settings = get_settings()

# Separate caches with different TTLs for different data shapes.
quote_cache: TTLCache = TTLCache(maxsize=512, ttl=_settings.CACHE_TTL_SECONDS)
search_cache: TTLCache = TTLCache(maxsize=256, ttl=_settings.CACHE_TTL_SECONDS * 5)
history_cache: TTLCache = TTLCache(maxsize=256, ttl=_settings.CACHE_TTL_SECONDS * 5)
trending_cache: TTLCache = TTLCache(maxsize=8, ttl=_settings.CACHE_TTL_SECONDS)


def cache_get(cache: TTLCache, key: str) -> Optional[Any]:
    return cache.get(key)


def cache_set(cache: TTLCache, key: str, value: Any) -> None:
    cache[key] = value
