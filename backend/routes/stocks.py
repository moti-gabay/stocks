"""Stock-related routes."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from models.stock import HistoryResponse, Quote, SearchResult
from services import stock_service as stock_provider

router = APIRouter(prefix="/stocks", tags=["stocks"])


@router.get("/search", response_model=list[SearchResult])
async def search(q: str = Query("", min_length=0, max_length=64), limit: int = Query(8, ge=1, le=20)):
    return await stock_provider.search_stocks(q, limit=limit)


@router.get("/{symbol}", response_model=Quote)
async def get_quote(symbol: str):
    quote = await stock_provider.get_quote(symbol)
    if quote is None:
        raise HTTPException(status_code=404, detail=f"Stock '{symbol}' not found")
    return quote


@router.get("/{symbol}/history", response_model=HistoryResponse)
async def get_history(symbol: str, range: str = Query("1M")):
    return await stock_provider.get_history(symbol, range)
