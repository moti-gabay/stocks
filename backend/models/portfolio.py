"""Portfolio models — Phase 2 foundation."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


class PortfolioPosition(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    symbol: str
    company_name: str
    shares: float
    average_price: float
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    notes: Optional[str] = None

    @field_validator("symbol")
    @classmethod
    def upper_symbol(cls, v: str) -> str:
        return v.strip().upper()

    @field_validator("shares")
    @classmethod
    def positive_shares(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("shares must be positive")
        return v

    @field_validator("average_price")
    @classmethod
    def positive_price(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("average_price must be positive")
        return v


class PortfolioPositionCreate(BaseModel):
    symbol: str
    company_name: Optional[str] = None
    shares: float
    average_price: float
    notes: Optional[str] = None


class PortfolioPositionWithMarket(PortfolioPosition):
    """Position enriched with live market quote — used in API responses."""
    current_price: Optional[float] = None
    market_value: Optional[float] = None
    cost_basis: Optional[float] = None
    pnl: Optional[float] = None
    pnl_percent: Optional[float] = None
    day_change_percent: Optional[float] = None


class PortfolioSummary(BaseModel):
    total_value: float = 0.0
    total_cost: float = 0.0
    total_pnl: float = 0.0
    total_pnl_percent: float = 0.0
    day_change: float = 0.0
    day_change_percent: float = 0.0
    positions: list[PortfolioPositionWithMarket] = []
