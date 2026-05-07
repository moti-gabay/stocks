"""Portfolio routes."""
from __future__ import annotations

from fastapi import APIRouter, Header, HTTPException

from models.portfolio import PortfolioPosition, PortfolioPositionCreate, PortfolioSummary
from services import portfolio_service

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


def _user(x_user_id: str | None) -> str:
    return (x_user_id or "default").strip() or "default"


@router.get("", response_model=PortfolioSummary)
async def get_portfolio(x_user_id: str | None = Header(default=None, alias="X-User-Id")):
    return await portfolio_service.get_summary(_user(x_user_id))


@router.post("", response_model=PortfolioPosition, status_code=201)
async def add_position(
    payload: PortfolioPositionCreate,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
):
    return await portfolio_service.add_position(payload, _user(x_user_id))


@router.delete("/{position_id}", status_code=200)
async def remove_position(
    position_id: str,
    x_user_id: str | None = Header(default=None, alias="X-User-Id"),
):
    deleted = await portfolio_service.remove_position(position_id, _user(x_user_id))
    if not deleted:
        raise HTTPException(status_code=404, detail="Position not found")
    return {"ok": True, "id": position_id}
