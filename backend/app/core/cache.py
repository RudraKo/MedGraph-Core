from __future__ import annotations

import json
from typing import Any

import redis.asyncio as aioredis
import structlog

from app.core.config import get_settings

logger = structlog.get_logger(__name__)


class CacheManager:
    """Async Redis cache manager with graceful failover/fallback."""

    def __init__(self) -> None:
        self.settings = get_settings()
        self._redis: aioredis.Redis | None = None
        self._connected = False

    def _get_client(self) -> aioredis.Redis | None:
        if not self.settings.redis_enabled:
            return None

        if self._redis is None:
            try:
                self._redis = aioredis.from_url(
                    self.settings.redis_url,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=2.0,
                    socket_timeout=2.0,
                )
            except Exception as exc:
                logger.warning("redis_init_failed", error=str(exc))
                self._redis = None

        return self._redis

    async def ping(self) -> bool:
        """Verify Redis connectivity."""
        client = self._get_client()
        if not client:
            return False
        try:
            return await client.ping()
        except Exception:
            return False

    async def get(self, key: str) -> Any | None:
        """Fetch a value from Redis; returns None on cache miss or connection failure."""
        client = self._get_client()
        if not client:
            return None

        try:
            val = await client.get(key)
            if val:
                return json.loads(val)
        except Exception as exc:
            logger.warning("redis_get_failed", key=key, error=str(exc))
            # Safe fallback: treat as cache miss
        return None

    async def set(self, key: str, value: Any, ttl: int = 3600) -> bool:
        """Write a value to Redis; returns False on connection failure."""
        client = self._get_client()
        if not client:
            return False

        try:
            serialized = json.dumps(value)
            await client.set(key, serialized, ex=ttl)
            return True
        except Exception as exc:
            logger.warning("redis_set_failed", key=key, error=str(exc))
            return False

    async def delete(self, key: str) -> bool:
        """Remove a key from cache."""
        client = self._get_client()
        if not client:
            return False
        try:
            await client.delete(key)
            return True
        except Exception as exc:
            logger.warning("redis_delete_failed", key=key, error=str(exc))
            return False

    async def close(self) -> None:
        """Close connection pools."""
        if self._redis:
            try:
                await self._redis.aclose()
            except Exception:
                pass
            self._redis = None


# Module singleton
cache_manager = CacheManager()
