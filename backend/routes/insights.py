"""AI insights routes."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from services import ai_insights, stock_service

router = APIRouter(prefix="/stocks", tags=["insights"])


@router.get("/{symbol}/insights")
async def get_insights(symbol: str):
    quote = await stock_service.get_quote(symbol)
    if quote is None:
        raise HTTPException(status_code=404, detail=f"Stock '{symbol}' not found")
    history = await stock_service.get_history(symbol, "1M")
    insights = await ai_insights.generate_insights(quote, history)
    return {"symbol": quote.symbol, "insights": insights}
