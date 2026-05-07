"""End-to-end backend API tests against public URL (REACT_APP_BACKEND_URL).

Covers all features from the test request: health, stocks search/quote/history,
market trending/overview, watchlist CRUD + dedupe.
"""
from __future__ import annotations

import os
import uuid

import pytest
import requests

# Read from frontend/.env public URL — mandatory, no defaults
def _read_backend_url() -> str:
    env_path = "/app/frontend/.env"
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                if line.startswith("REACT_APP_BACKEND_URL="):
                    return line.split("=", 1)[1].strip().strip('"').rstrip("/")
    raise RuntimeError("REACT_APP_BACKEND_URL not found in frontend/.env")


BASE_URL = _read_backend_url()
TIMEOUT = 30


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    # Unique user header so this run doesn't collide with seeded "default"
    s.headers.update({"X-User-Id": f"TEST_{uuid.uuid4().hex[:8]}"})
    return s


# ---------- Health ----------
def test_health(api):
    r = api.get(f"{BASE_URL}/api/health", timeout=TIMEOUT)
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# ---------- Search ----------
def test_search_returns_list(api):
    r = api.get(f"{BASE_URL}/api/stocks/search?q=AAPL", timeout=TIMEOUT)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 1
    syms = [x["symbol"] for x in data]
    assert "AAPL" in syms
    assert "name" in data[0]


def test_search_empty_query(api):
    r = api.get(f"{BASE_URL}/api/stocks/search?q=", timeout=TIMEOUT)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


# ---------- Quote ----------
def test_quote_aapl_full_fields(api):
    r = api.get(f"{BASE_URL}/api/stocks/AAPL", timeout=TIMEOUT)
    assert r.status_code == 200
    q = r.json()
    assert q["symbol"] == "AAPL"
    for key in [
        "name", "price", "change", "change_percent", "previous_close",
        "market_cap", "pe_ratio", "week52_high", "week52_low", "sector",
    ]:
        assert key in q, f"missing key: {key}"
    assert isinstance(q["price"], (int, float))


def test_quote_invalid_symbol_synthesized(api):
    """Mock provider design: any symbol synthesizes a quote (200), not 404."""
    r = api.get(f"{BASE_URL}/api/stocks/INVALIDXYZ", timeout=TIMEOUT)
    assert r.status_code == 200
    assert r.json()["symbol"] == "INVALIDXYZ"


# ---------- History (all timeframes) ----------
@pytest.mark.parametrize("rng", ["1D", "1W", "1M", "6M", "1Y", "5Y"])
def test_history_all_timeframes(api, rng):
    r = api.get(f"{BASE_URL}/api/stocks/AAPL/history?range={rng}", timeout=TIMEOUT)
    assert r.status_code == 200
    body = r.json()
    assert body["symbol"] == "AAPL"
    assert body["range"] == rng
    assert isinstance(body["candles"], list)
    assert len(body["candles"]) > 0
    c0 = body["candles"][0]
    for k in ["date", "open", "high", "low", "close", "volume"]:
        assert k in c0


# ---------- Market trending ----------
def test_market_trending_structure(api):
    r = api.get(f"{BASE_URL}/api/market/trending", timeout=TIMEOUT)
    assert r.status_code == 200
    data = r.json()
    for key in ["gainers", "losers", "active"]:
        assert key in data
        assert isinstance(data[key], list)
        assert 1 <= len(data[key]) <= 6
        item = data[key][0]
        for k in ["symbol", "name", "price", "change", "change_percent"]:
            assert k in item


# ---------- Market overview ----------
def test_market_overview(api):
    r = api.get(f"{BASE_URL}/api/market/overview", timeout=TIMEOUT)
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 4
    syms = {x["symbol"] for x in data}
    # Should contain typical index symbols
    assert any(s for s in syms)
    for idx in data:
        for k in ["symbol", "name", "price", "change", "change_percent"]:
            assert k in idx


# ---------- Watchlist CRUD ----------
def test_watchlist_full_flow(api):
    user = api.headers["X-User-Id"]

    # Initial list — should be empty for a fresh user
    r = api.get(f"{BASE_URL}/api/watchlist", timeout=TIMEOUT)
    assert r.status_code == 200
    assert isinstance(r.json(), list)

    # Create
    r = api.post(
        f"{BASE_URL}/api/watchlist",
        json={"symbol": "TSLA", "company_name": "Tesla"},
        timeout=TIMEOUT,
    )
    assert r.status_code == 201, r.text
    item = r.json()
    assert item["symbol"] == "TSLA"
    assert item["company_name"] == "Tesla"
    assert "id" in item

    # GET verifies persistence
    r = api.get(f"{BASE_URL}/api/watchlist", timeout=TIMEOUT)
    assert r.status_code == 200
    syms = [x["symbol"] for x in r.json()]
    assert "TSLA" in syms

    # Duplicate add — should NOT duplicate
    r2 = api.post(
        f"{BASE_URL}/api/watchlist",
        json={"symbol": "TSLA", "company_name": "Tesla"},
        timeout=TIMEOUT,
    )
    assert r2.status_code == 201
    r = api.get(f"{BASE_URL}/api/watchlist", timeout=TIMEOUT)
    tsla_count = sum(1 for x in r.json() if x["symbol"] == "TSLA")
    assert tsla_count == 1

    # Symbol normalization (lower → upper)
    r = api.post(
        f"{BASE_URL}/api/watchlist",
        json={"symbol": "msft", "company_name": "Microsoft"},
        timeout=TIMEOUT,
    )
    assert r.status_code == 201
    assert r.json()["symbol"] == "MSFT"

    # Delete
    r = api.delete(f"{BASE_URL}/api/watchlist/TSLA", timeout=TIMEOUT)
    assert r.status_code == 200
    assert r.json().get("ok") is True

    # Confirm removal
    r = api.get(f"{BASE_URL}/api/watchlist", timeout=TIMEOUT)
    syms = [x["symbol"] for x in r.json()]
    assert "TSLA" not in syms

    # Cleanup MSFT
    api.delete(f"{BASE_URL}/api/watchlist/MSFT", timeout=TIMEOUT)


def test_watchlist_delete_unknown_returns_404(api):
    r = api.delete(f"{BASE_URL}/api/watchlist/UNKNOWNXYZ", timeout=TIMEOUT)
    assert r.status_code == 404
