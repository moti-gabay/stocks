"""Seed demo watchlist data so the watchlist page is populated on first run."""
import asyncio

from core.db import get_db
from core.logger import get_logger, setup_logging
from models.watchlist import WatchlistCreate
from services import watchlist_service

setup_logging()
logger = get_logger("seed")

DEMO_SYMBOLS = [
    ("AAPL", "Apple Inc."),
    ("MSFT", "Microsoft Corporation"),
    ("NVDA", "NVIDIA Corporation"),
    ("TSLA", "Tesla, Inc."),
    ("GOOGL", "Alphabet Inc."),
]


async def main():
    db = get_db()
    existing = await db.watchlist.count_documents({"user_id": "default"})
    if existing > 0:
        logger.info("Watchlist already seeded (%s items)", existing)
        return
    for sym, name in DEMO_SYMBOLS:
        await watchlist_service.add_item(
            WatchlistCreate(symbol=sym, company_name=name), user_id="default"
        )
        logger.info("Seeded %s", sym)
    logger.info("Done.")


if __name__ == "__main__":
    asyncio.run(main())
