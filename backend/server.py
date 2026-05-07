"""StockWise API — entrypoint.

Architecture: routes -> services -> providers. Errors centralised, requests
logged, and per-IP rate limiting applied.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.middleware.cors import CORSMiddleware

from core.config import get_settings
from core.logger import get_logger, setup_logging
from core.middleware import LoggingMiddleware, RateLimitMiddleware
from routes.market import router as market_router
from routes.stocks import router as stocks_router
from routes.watchlist import router as watchlist_router
from routes.portfolio import router as portfolio_router
from routes.insights import router as insights_router

setup_logging()
logger = get_logger("server")
settings = get_settings()

app = FastAPI(
    title="StockWise API",
    description="Stock market analytics & watchlist service.",
    version="1.0.0",
)

# Middlewares (order: CORS outermost)
app.add_middleware(LoggingMiddleware)
app.add_middleware(RateLimitMiddleware, requests_per_minute=240)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=settings.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Centralised error handlers
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": "http_error", "status": exc.status_code, "message": exc.detail},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return JSONResponse(
        status_code=422,
        content={"error": "validation_error", "status": 422, "message": exc.errors()},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("unhandled error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"error": "server_error", "status": 500, "message": "Internal server error"},
    )


# All API routes are mounted under /api
from fastapi import APIRouter

api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"name": "StockWise API", "version": "1.0.0", "status": "ok"}


@api_router.get("/health")
async def health():
    return {"status": "ok"}


api_router.include_router(stocks_router)
api_router.include_router(insights_router)
api_router.include_router(market_router)
api_router.include_router(watchlist_router)
api_router.include_router(portfolio_router)

app.include_router(api_router)


@app.on_event("startup")
async def on_startup():
    logger.info("StockWise API starting up. CORS=%s", settings.CORS_ORIGINS)


@app.on_event("shutdown")
async def on_shutdown():
    logger.info("StockWise API shutting down")
