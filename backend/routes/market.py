"""Market-wide routes (trending + overview)."""
from __future__ import annotations

from fastapi import APIRouter

from models.stock import IndexQuote, MarketTrending
from services import stock_service as stock_provider

router = APIRouter(prefix="/market", tags=["market"])


@router.get("/trending", response_model=MarketTrending)
async def trending():
    data = await stock_provider.get_trending()
    return MarketTrending(**data)


@router.get("/overview", response_model=list[IndexQuote])
async def overview():
    return await stock_provider.get_market_overview()
