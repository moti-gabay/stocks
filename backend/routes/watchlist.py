"""Watchlist routes."""
from __future__ import annotations

from fastapi import APIRouter, Header, HTTPException

from models.watchlist import WatchlistCreate, WatchlistItem
from services import watchlist_service

router = APIRouter(prefix="/watchlist", tags=["watchlist"])


def _user_from_header(x_user_id: str | None) -> str:
    return (x_user_id or "default").strip() or "default"


@router.get("", response_model=list[WatchlistItem])
async def list_watchlist(x_user_id: str | None = Header(default=None, alias="X-User-Id")):
    return await watchlist_service.list_items(_user_from_header(x_user_id))


@router.post("", response_model=WatchlistItem, status_code=201)
async def add_to_watchlist(
    payload: WatchlistCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
):
    return await watchlist_service.add_item(payload, _user_from_header(x_user_id))


@router.delete("/{symbol}", status_code=200)
async def remove_from_watchlist(
    symbol: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
):
    deleted = await watchlist_service.remove_item(symbol, _user_from_header(x_user_id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Symbol not in watchlist")
    return {"ok": True, "symbol": symbol.strip().upper()}
