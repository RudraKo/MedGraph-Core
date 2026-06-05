"""
Mediko Knowledge — Application Configuration.

All settings are loaded from environment variables with sensible defaults
for local development.  Production deployments MUST override DATABASE_URL,
REDIS_URL, and OPENFDA_API_KEY via the process environment or a .env file.
"""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Typed, validated application settings backed by environment variables."""

    # ── General ──────────────────────────────────────────────────────────
    app_name: str = "Mediko Knowledge API"
    app_version: str = "1.0.0"
    environment: str = "development"
    debug: bool = False
    log_level: str = "INFO"
    ocr_language: str = "eng"
    tesseract_cmd: str = ""

    # ── PostgreSQL ───────────────────────────────────────────────────────
    database_url: str = (
        "postgresql+asyncpg://postgres:postgres@localhost:5432/mediko_knowledge"
    )
    medgraph_database_url: str = "sqlite:///./medgraph.db"
    mediko_base_url: str = "http://localhost:8000"
    database_echo: bool = False
    sqlalchemy_echo: bool = False
    database_pool_size: int = 20
    database_max_overflow: int = 10

    # ── Redis & Celery ───────────────────────────────────────────────────
    redis_url: str = "redis://localhost:6379/0"
    redis_enabled: bool = True
    celery_enabled: bool = False
    celery_broker_url: str = "redis://localhost:6379/0"
    cache_ttl_seconds: int = 3600          # 1 hour — drug profiles
    cache_key_prefix: str = "medgraph:"
    fda_cache_ttl_seconds: int = 86400     # 24 hours — FDA payloads
    rate_limit_per_minute: int = 60        # Max requests per IP per minute
    rate_limit_enabled: bool = True

    # ── Security & CORS ──────────────────────────────────────────────────
    cors_origins: str = "*"                # Comma-separated list of allowed origins

    # ── OpenFDA ──────────────────────────────────────────────────────────
    openfda_base_url: str = "https://api.fda.gov"
    openfda_api_key: str = ""
    openfda_timeout_seconds: int = 15

    # ── Search ───────────────────────────────────────────────────────────
    search_default_limit: int = 10
    search_max_limit: int = 100
    search_min_score: float = 0.3

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Singleton accessor — cached after first call."""
    return Settings()
