"""
Mediko Knowledge — Health Check Router.

Provides liveness and readiness probes for container orchestrators.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.session import get_db

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Liveness probe")
async def health() -> dict:
    """Lightweight liveness probe — confirms the process is running."""
    settings = get_settings()
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
    }


@router.get("/health/ready", summary="Readiness probe")
async def readiness(db: AsyncSession = Depends(get_db)) -> dict:
    """Readiness probe — verifies the database connection is alive."""
    try:
        await db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "unavailable"

    ready = db_status == "connected"
    return {
        "status": "ready" if ready else "not_ready",
        "checks": {"database": db_status},
    }
