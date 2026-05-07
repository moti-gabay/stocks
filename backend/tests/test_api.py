"""Backend tests — services + API endpoints. Uses TestClient (sync)."""
from __future__ import annotations

import os
from unittest.mock import patch

# Ensure env loaded before importing app
os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "stockwise_test")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from server import app  # noqa: E402
from models.stock import Candle, HistoryResponse, IndexQuote, Quote, SearchResult  # noqa: E402

client = TestClient(app)


def _fake_quote(symbol="AAPL", price=190.0):
    return Quote(
        symbol=symbol,
        name=f"{symbol} Corp",
        exchange="NASDAQ",
        currency="USD",
        price=price,
        change=2.0,
        change_percent=1.05,
        previous_close=price - 2.0,
    )


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


def test_search_with_mock():
    fake = [SearchResult(symbol="AAPL", name="Apple Inc.", exchange="NASDAQ", type="EQUITY")]
    with patch("services.stock_service.search_stocks", return_value=fake):
        r = client.get("/api/stocks/search?q=AAPL")
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert data[0]["symbol"] == "AAPL"


def test_get_quote_mocked():
    with patch("services.stock_service.get_quote", return_value=_fake_quote("AAPL")):
        r = client.get("/api/stocks/AAPL")
    assert r.status_code == 200
    body = r.json()
    assert body["symbol"] == "AAPL"
    assert body["price"] == 190.0


def test_get_quote_not_found():
    with patch("services.stock_service.get_quote", return_value=None):
        r = client.get("/api/stocks/ZZZZ")
    assert r.status_code == 404


def test_history_mocked():
    fake = HistoryResponse(
        symbol="AAPL",
        range="1M",
        interval="1d",
        candles=[Candle(date="2024-01-01T00:00:00", open=1, high=2, low=0.5, close=1.5, volume=100)],
    )
    with patch("services.stock_service.get_history", return_value=fake):
        r = client.get("/api/stocks/AAPL/history?range=1M")
    assert r.status_code == 200
    assert r.json()["symbol"] == "AAPL"
    assert len(r.json()["candles"]) == 1


def test_market_overview_mocked():
    fake = [IndexQuote(symbol="^GSPC", name="S&P 500", price=5000, change=10, change_percent=0.2, sparkline=[1, 2, 3])]
    with patch("services.stock_service.get_market_overview", return_value=fake):
        r = client.get("/api/market/overview")
    assert r.status_code == 200
    assert r.json()[0]["symbol"] == "^GSPC"


def test_watchlist_flow_mocked(monkeypatch):
    """Smoke-test add/list/delete using a fake in-memory store."""
    store: list[dict] = []

    async def _list(user_id="default"):
        from models.watchlist import WatchlistItem
        return [WatchlistItem(**x) for x in store]

    async def _add(payload, user_id="default"):
        from models.watchlist import WatchlistItem
        item = WatchlistItem(symbol=payload.symbol, company_name=payload.company_name or payload.symbol)
        store.append(item.model_dump())
        return item

    async def _remove(symbol, user_id="default"):
        before = len(store)
        store[:] = [x for x in store if x["symbol"] != symbol.upper()]
        return len(store) < before

    monkeypatch.setattr("services.watchlist_service.list_items", _list)
    monkeypatch.setattr("services.watchlist_service.add_item", _add)
    monkeypatch.setattr("services.watchlist_service.remove_item", _remove)

    r = client.post("/api/watchlist", json={"symbol": "TSLA", "company_name": "Tesla"})
    assert r.status_code == 201
    r = client.get("/api/watchlist")
    assert any(x["symbol"] == "TSLA" for x in r.json())
    r = client.delete("/api/watchlist/TSLA")
    assert r.status_code == 200
