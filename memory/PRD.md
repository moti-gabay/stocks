# StockWise — Stock Market Analytics Platform

## Original Problem Statement
Build a modern Full Stack stock market analytics platform with a professional SaaS-level financial dashboard UI, including stock search, details with charts, historical data, watchlist, dashboard, and dark/light mode.

## Architecture
- **Backend**: FastAPI + Motor (async MongoDB) + Pydantic v2. Layered: routes → services → providers. In-memory TTL cache, rate limiting, request logging, centralised error handling.
- **Frontend**: React 19 + React Query + Zustand + Recharts + TailwindCSS + shadcn/ui. Layered: pages → components → hooks → api.
- **Data Provider**: Deterministic mock provider (yfinance was rate-limited in cloud env). Clean abstraction allows swap for Alpha Vantage / Finnhub / Twelve Data by replacing `services/mock_provider.py` with another module exposing the same async API.

## Implemented (2026-02-07)
### Backend
- `/api/health`, `/api/stocks/search`, `/api/stocks/{symbol}`, `/api/stocks/{symbol}/history`
- `/api/market/trending`, `/api/market/overview`
- `/api/watchlist` GET/POST/DELETE (per-user via X-User-Id header)
- 7 pytest tests passing (services + API)
- Seeder script (`seed.py`)
- Docker support
- Per-IP rate limiting + LoggingMiddleware

### Frontend
- Dashboard with market overview indices, top gainers/losers/active (sparklines)
- Stock details page: company info, price widget, line/candlestick charts, multi-timeframe (1D-5Y), key stats (12 metrics), about section
- Historical data table: sort, paginate, date filter, CSV export
- Watchlist page: add/remove/persist, live quotes per row
- Search bar with debounce, keyboard nav, autocomplete
- Dark/light theme toggle (Zustand + localStorage)
- Loading skeletons, empty states, error boundary
- 404 page
- Responsive (mobile/tablet/desktop)
- Docker support (nginx)

## Backlog (P0 = next)
- P1: Real provider integration (Alpha Vantage / Finnhub) once API key supplied
- P1: WebSocket-driven real-time price updates
- P1: JWT authentication + multi-user portfolios
- P2: Portfolio tracker with P&L
- P2: Financial news section
- P2: AI-generated stock insights (Claude / OpenAI)
- P2: Candlestick pattern detection

## User Personas
- Casual investor browsing dashboard, building watchlist
- Active trader analyzing charts at multiple timeframes
- Demo viewer evaluating the platform
