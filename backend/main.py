"""
Mediko Knowledge API — Application Entry Point.

Creates and configures the FastAPI application:
* Registers all v1 routers under ``/api/v1``
* Mounts a global exception handler for ``AppException`` subclasses
* Initialises structured logging on startup

Run locally:
    uvicorn main:app --reload --port 8000
"""

from __future__ import annotations

from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.logging import setup_logging
from app.services.fda_client import fda_client
from app.core.cache import cache_manager
from app.core.middleware import CorrelationIdMiddleware, RateLimitMiddleware

# ── Routers ──────────────────────────────────────────────────────────────────
from app.api.health import router as health_router
from app.api.drugs import router as drugs_router
from app.api.interactions import router as interactions_router
from app.api.fda import router as fda_router
from app.api.analytics import router as analytics_router

# MedGraph Core v1 Routers
from app.api.v1.auth import router as auth_router_v1
from app.api.v1.ocr import router as ocr_router_v1
from app.api.v1.prescriptions import router as prescriptions_router_v1
from app.api.v1.scheduling import router as scheduling_router_v1
from app.api.v1.jobs import router as jobs_router_v1
from app.api.v1.interactions import router as interactions_router_v1

logger = structlog.get_logger(__name__)


# ── Lifespan ─────────────────────────────────────────────────────────────────


@asynccontextmanager
async def lifespan(application: FastAPI):  # noqa: ANN201
    """Startup / shutdown hook."""
    setup_logging()
    settings = get_settings()
    logger.info(
        "startup",
        app=settings.app_name,
        version=settings.app_version,
        env=settings.environment,
    )
    yield
    # Shutdown resource pools
    await fda_client.close()
    await cache_manager.close()
    logger.info("shutdown")


# ── App factory ──────────────────────────────────────────────────────────────

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Healthcare Drug Intelligence Platform — "
        "drug search, profiles, FDA alerts, interaction graphs, and analytics."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# ── Middleware ────────────────────────────────────────────────────────────────

cors_origins_list = [
    o.strip() for o in settings.cors_origins.split(",") if o.strip()
]
allow_credentials = False if "*" in cors_origins_list else True

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins_list,
    allow_credentials=allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(RateLimitMiddleware)
app.add_middleware(CorrelationIdMiddleware)


# ── Global exception handler ────────────────────────────────────────────────


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
    logger.warning(
        "app_exception",
        path=request.url.path,
        status=exc.status_code,
        message=exc.message,
    )
    return JSONResponse(
        status_code=exc.status_code,
        content={"success": False, "error": exc.message},
    )


# ── Register routers ────────────────────────────────────────────────────────

app.include_router(health_router)
app.include_router(drugs_router, prefix="/api/v1")
app.include_router(interactions_router, prefix="/api/v1")
app.include_router(fda_router, prefix="/api/v1")
app.include_router(analytics_router, prefix="/api/v1")

# MedGraph Core v1 Routers Registration
app.include_router(auth_router_v1, prefix="/api/v1")
app.include_router(ocr_router_v1, prefix="/api/v1")
app.include_router(prescriptions_router_v1, prefix="/api/v1")
app.include_router(scheduling_router_v1, prefix="/api/v1")
app.include_router(jobs_router_v1, prefix="/api/v1")
app.include_router(interactions_router_v1, prefix="/api/v1")


# ── Root ─────────────────────────────────────────────────────────────────────


@app.get("/", include_in_schema=False)
async def root() -> dict:
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
    }
