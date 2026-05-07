"""Portfolio service — MongoDB persistence."""
from __future__ import annotations

from typing import List

from core.db import get_db
from core.logger import get_logger
from models.portfolio import (
    PortfolioPosition,
    PortfolioPositionCreate,
    PortfolioPositionWithMarket,
    PortfolioSummary,
)
from . import stock_service

logger = get_logger("portfolio_service")
COLLECTION = "portfolio"


async def list_positions(user_id: str = "default") -> List[PortfolioPosition]:
    db = get_db()
    docs = await db[COLLECTION].find({"user_id": user_id}, {"_id": 0}).sort("added_at", -1).to_list(500)
    out: List[PortfolioPosition] = []
    for d in docs:
        d.pop("user_id", None)
        out.append(PortfolioPosition(**d))
    return out


async def add_position(payload: PortfolioPositionCreate, user_id: str = "default") -> PortfolioPosition:
    db = get_db()
    pos = PortfolioPosition(
        symbol=payload.symbol,
        company_name=payload.company_name or payload.symbol,
        shares=payload.shares,
        average_price=payload.average_price,
        notes=payload.notes,
    )
    doc = pos.model_dump()
    doc["added_at"] = doc["added_at"].isoformat()
    doc["user_id"] = user_id
    await db[COLLECTION].insert_one(doc)
    return pos


async def remove_position(position_id: str, user_id: str = "default") -> bool:
    db = get_db()
    result = await db[COLLECTION].delete_one({"user_id": user_id, "id": position_id})
    return result.deleted_count > 0


async def get_summary(user_id: str = "default") -> PortfolioSummary:
    positions = await list_positions(user_id)
    if not positions:
        return PortfolioSummary()
    enriched: list[PortfolioPositionWithMarket] = []
    total_value = total_cost = day_change = 0.0
    for p in positions:
        quote = await stock_service.get_quote(p.symbol)
        price = quote.price if quote else p.average_price
        day_pct = quote.change_percent if quote else 0.0
        cost = p.shares * p.average_price
        market_value = p.shares * price
        pnl = market_value - cost
        pnl_pct = (pnl / cost * 100.0) if cost else 0.0
        # Approximate position day-change in dollar terms
        prev = quote.previous_close if quote and quote.previous_close else price
        day_change += (price - prev) * p.shares
        total_value += market_value
        total_cost += cost
        enriched.append(
            PortfolioPositionWithMarket(
                **p.model_dump(),
                current_price=price,
                market_value=market_value,
                cost_basis=cost,
                pnl=pnl,
                pnl_percent=pnl_pct,
                day_change_percent=day_pct,
            )
        )
    total_pnl = total_value - total_cost
    return PortfolioSummary(
        total_value=total_value,
        total_cost=total_cost,
        total_pnl=total_pnl,
        total_pnl_percent=(total_pnl / total_cost * 100.0) if total_cost else 0.0,
        day_change=day_change,
        day_change_percent=(day_change / (total_value - day_change) * 100.0) if total_value - day_change else 0.0,
        positions=enriched,
    )
