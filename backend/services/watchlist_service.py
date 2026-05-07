"""Watchlist service — MongoDB persistence."""
from __future__ import annotations

from typing import List, Optional

from core.db import get_db
from core.logger import get_logger
from models.watchlist import WatchlistCreate, WatchlistItem

logger = get_logger("watchlist_service")
COLLECTION = "watchlist"


async def list_items(user_id: str = "default") -> List[WatchlistItem]:
    db = get_db()
    docs = await db[COLLECTION].find({"user_id": user_id}, {"_id": 0}).sort("added_at", -1).to_list(500)
    items: List[WatchlistItem] = []
    for d in docs:
        d.pop("user_id", None)
        items.append(WatchlistItem(**d))
    return items


async def add_item(payload: WatchlistCreate, user_id: str = "default") -> WatchlistItem:
    db = get_db()
    company = payload.company_name or payload.symbol

    # upsert: avoid duplicates per user
    existing = await db[COLLECTION].find_one(
        {"user_id": user_id, "symbol": payload.symbol}, {"_id": 0}
    )
    if existing:
        existing.pop("user_id", None)
        return WatchlistItem(**existing)

    item = WatchlistItem(symbol=payload.symbol, company_name=company)
    doc = item.model_dump()
    doc["added_at"] = doc["added_at"].isoformat()
    doc["user_id"] = user_id
    await db[COLLECTION].insert_one(doc)
    return item


async def remove_item(symbol: str, user_id: str = "default") -> bool:
    db = get_db()
    result = await db[COLLECTION].delete_one(
        {"user_id": user_id, "symbol": symbol.strip().upper()}
    )
    return result.deleted_count > 0


async def has_item(symbol: str, user_id: str = "default") -> bool:
    db = get_db()
    doc = await db[COLLECTION].find_one(
        {"user_id": user_id, "symbol": symbol.strip().upper()}
    )
    return doc is not None
