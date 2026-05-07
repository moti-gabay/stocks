"""Pydantic models for stock-related responses (normalised internal format)."""
from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SearchResult(BaseModel):
    symbol: str
    name: str
    exchange: Optional[str] = None
    type: Optional[str] = None


class Quote(BaseModel):
    symbol: str
    name: str
    exchange: Optional[str] = None
    currency: Optional[str] = "USD"
    price: float
    change: float
    change_percent: float
    previous_close: Optional[float] = None
    open: Optional[float] = None
    day_high: Optional[float] = None
    day_low: Optional[float] = None
    volume: Optional[int] = None
    market_cap: Optional[int] = None
    pe_ratio: Optional[float] = None
    eps: Optional[float] = None
    dividend_yield: Optional[float] = None
    beta: Optional[float] = None
    week52_high: Optional[float] = None
    week52_low: Optional[float] = None
    sector: Optional[str] = None
    industry: Optional[str] = None
    description: Optional[str] = None
    website: Optional[str] = None
    logo: Optional[str] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class Candle(BaseModel):
    date: str  # ISO date
    open: float
    high: float
    low: float
    close: float
    volume: int


class HistoryResponse(BaseModel):
    symbol: str
    range: str
    interval: str
    candles: List[Candle]


class TrendingItem(BaseModel):
    symbol: str
    name: str
    price: float
    change: float
    change_percent: float
    volume: Optional[int] = None
    sparkline: List[float] = []


class MarketTrending(BaseModel):
    gainers: List[TrendingItem]
    losers: List[TrendingItem]
    active: List[TrendingItem]


class IndexQuote(BaseModel):
    symbol: str
    name: str
    price: float
    change: float
    change_percent: float
    sparkline: List[float] = []


class MarketOverview(BaseModel):
    indices: List[IndexQuote]
