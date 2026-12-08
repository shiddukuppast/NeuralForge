from __future__ import annotations

import logging
from typing import Any

import certifi
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.collection import Collection
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.core.config import settings

logger = logging.getLogger(__name__)


class DatabaseUnavailableError(RuntimeError):
    """Raised when MongoDB cannot be reached or is not configured."""


class MongoDatabaseManager:
    def __init__(self) -> None:
        self._client: MongoClient[dict[str, Any]] | None = None
        self._db: Database[dict[str, Any]] | None = None
        self._indexes_created = False
        self._last_error: str | None = None

    def connect(self) -> bool:
        """Initialize the PyMongo client, verify connectivity, and ensure indexes."""
        try:
            if self._client is None:
                self._client = MongoClient(
                    settings.mongodb_uri,
                    tlsCAFile=certifi.where(),
                    serverSelectionTimeoutMS=10000,
                    connectTimeoutMS=10000,
                )
                self._db = self._client[settings.mongodb_db_name]

            self._client.admin.command("ping")
            self._ensure_indexes()
            self._last_error = None
            return True
        except PyMongoError as exc:
            self._last_error = str(exc)
            logger.warning("MongoDB connection unavailable: %s", exc)
            return False

    def _ensure_indexes(self) -> None:
        if self._db is None or self._indexes_created:
            return
        self._db["conversations"].create_index([("updated_at", DESCENDING)])
        self._db["conversations"].create_index(
            [("owner_id", ASCENDING), ("updated_at", DESCENDING)]
        )
        self._db["messages"].create_index(
            [("conversation_id", ASCENDING), ("created_at", ASCENDING)]
        )
        self._db["users"].create_index([("email", ASCENDING)], unique=True)
        self._indexes_created = True

    def close(self) -> None:
        if self._client is not None:
            self._client.close()
            self._client = None
            self._db = None
            self._indexes_created = False

    def check_health(self) -> dict[str, Any]:
        """Return non-sensitive MongoDB connection status."""
        connected = self.connect()
        return {
            "connected": connected,
            "database": settings.mongodb_db_name,
            "error": None if connected else "MongoDB server unreachable",
        }

    def get_database(self) -> Database[dict[str, Any]]:
        if not self.connect() or self._db is None:
            raise DatabaseUnavailableError(
                "MongoDB is currently unavailable. Verify MONGODB_URI and ensure MongoDB is running."
            )
        return self._db

    @property
    def conversations(self) -> Collection[dict[str, Any]]:
        return self.get_database()["conversations"]

    @property
    def messages(self) -> Collection[dict[str, Any]]:
        return self.get_database()["messages"]

    @property
    def users(self) -> Collection[dict[str, Any]]:
        return self.get_database()["users"]


db_manager = MongoDatabaseManager()
