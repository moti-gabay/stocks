"""MongoDB client singleton."""
from motor.motor_asyncio import AsyncIOMotorClient

from .config import get_settings

_settings = get_settings()
_client = AsyncIOMotorClient(_settings.MONGO_URL)
db = _client[_settings.DB_NAME]


def get_db():
    return db
