# StockWise — Stock Market Analytics Platform

A modern, full-stack stock market analytics platform with a SaaS-grade financial dashboard UI inspired by TradingView, Yahoo Finance, Robinhood, and Binance.

## Stack

**Backend** — FastAPI · Motor (MongoDB async) · Pydantic v2 · pytest
**Frontend** — React 19 · React Query · Zustand · Recharts · TailwindCSS · shadcn/ui
**Data** — Deterministic mock provider (Yahoo Finance / Alpha Vantage / Finnhub / Twelve Data drop-in compatible)

## Features

- Stock search with debounced autocomplete and keyboard navigation
- Stock details with company metadata, key stats (52w high/low, P/E, market cap, etc.)
- Interactive multi-timeframe chart (1D · 1W · 1M · 6M · 1Y · 5Y) with **line and candlestick** modes, custom tooltip, and smooth animations
- Historical data table with sorting, pagination, custom date-range filtering, and CSV export
- Personal watchlist persisted in MongoDB (one user per browser via auto-generated session id)
- Dashboard with market indices, top gainers, top losers, and most active — each with sparklines
- Full dark / light mode (preference stored in localStorage)
- Mobile-first responsive design
- Loading, empty, and error states for every async surface
- Error boundary, request logging, per-IP rate limiting, in-memory TTL caching, centralised error handling

## Folder Structure

```
/app
├── backend/
│   ├── core/                 # config, db, cache, logger, middleware
│   ├── models/               # Pydantic request/response schemas
│   ├── services/             # business logic + provider abstraction
│   │   ├── mock_provider.py  # built-in deterministic data provider
│   │   ├── stock_service.py  # facade with caching
│   │   └── watchlist_service.py
│   ├── routes/               # FastAPI routers (stocks, market, watchlist)
│   ├── tests/                # pytest unit + integration tests
│   ├── seed.py               # demo watchlist seeder
│   ├── server.py             # FastAPI entrypoint
│   ├── Dockerfile
│   └── .env.example
└── frontend/
    └── src/
        ├── api/              # axios client + endpoint wrappers
        ├── hooks/            # useDebounce, useStocks (React Query)
        ├── components/
        │   ├── chart/        # PriceChart (line/candle), TimeframeSelector, ChartTooltip
        │   ├── layout/       # Navbar, Layout
        │   ├── search/       # SearchBar
        │   ├── skeletons/    # CardSkeleton, ChartSkeleton, TableSkeleton
        │   ├── stock/        # StockCard, PriceWidget, KeyStats, Sparkline, IndexCard
        │   ├── table/        # HistoryTable
        │   ├── theme/        # ThemeToggle
        │   ├── ui/           # shadcn primitives
        │   └── ErrorBoundary.jsx
        ├── lib/              # format, csv
        ├── pages/            # Dashboard, StockDetails, Watchlist, NotFound
        ├── store/            # Zustand stores
        ├── types/            # JSDoc types
        ├── App.js
        └── index.css
```

## Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- MongoDB running locally (or accessible URL)
- Yarn (do not use npm)

### Backend

```bash
cd backend
cp .env.example .env       # adjust MONGO_URL / DB_NAME if needed
pip install -r requirements.txt
python seed.py             # seeds demo watchlist (optional)
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend

```bash
cd frontend
cp .env.example .env       # set REACT_APP_BACKEND_URL
yarn install
yarn start
```

### Docker

```bash
# backend
docker build -t stockwise-backend ./backend
docker run -p 8001:8001 --env-file backend/.env stockwise-backend

# frontend
docker build -t stockwise-frontend ./frontend
docker run -p 80:80 stockwise-frontend
```

## API Documentation

Base URL: `${REACT_APP_BACKEND_URL}/api`

| Method | Endpoint                      | Description                                 |
| ------ | ----------------------------- | ------------------------------------------- |
| GET    | `/health`                     | Health probe                                |
| GET    | `/stocks/search?q=&limit=`    | Autocomplete search by symbol or name       |
| GET    | `/stocks/{symbol}`            | Quote + company info for a symbol           |
| GET    | `/stocks/{symbol}/history?range=1D|1W|1M|6M|1Y|5Y` | OHLCV candles |
| GET    | `/market/trending`            | Top gainers, losers, and most active stocks |
| GET    | `/market/overview`            | Major indices with sparklines               |
| GET    | `/watchlist`                  | List watchlist for current user             |
| POST   | `/watchlist`                  | Add a symbol — body `{ symbol, company_name }` |
| DELETE | `/watchlist/{symbol}`         | Remove a symbol                             |

`X-User-Id` header (auto-set by frontend) scopes the watchlist per browser. Default user is `default` when omitted.

Interactive docs available at `${BACKEND}/docs`.

## Switching the Data Provider

The data layer is fully abstracted. To plug in **Alpha Vantage / Finnhub / Twelve Data**:

1. Create `backend/services/<provider>_provider.py` exposing the same async functions as `mock_provider.py` (`search_stocks`, `get_quote`, `get_history`, `get_trending`, `get_market_overview`).
2. Update the import in `backend/services/stock_service.py`:
   ```python
   from . import alpha_vantage_provider as _provider
   ```
3. Add the API key to `backend/.env`:
   ```
   ALPHA_VANTAGE_API_KEY=your_key_here
   ```

## Tests

```bash
cd backend
pytest tests/ -q
```

## Demo Data

Run `python backend/seed.py` to populate the default watchlist with five demo tickers (AAPL, MSFT, NVDA, TSLA, GOOGL).

## Notes

- Stock data is generated deterministically per symbol (seeded), so the same ticker always produces the same shape — perfect for demos and tests.
- Plug in a real provider via the abstraction above and the rest of the app keeps working unchanged.

## License

MIT
