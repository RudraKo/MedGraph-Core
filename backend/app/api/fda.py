"""
Mediko Knowledge — FDA Intelligence Router.

Endpoints:
    GET  /api/v1/fda/alerts?drug_name=...  — drug label warnings
    GET  /api/v1/fda/recalls?drug_name=... — enforcement recalls
"""

from __future__ import annotations

import structlog
from fastapi import APIRouter, HTTPException, Query

from app.core.config import get_settings
from app.core.cache import cache_manager
from app.core.exceptions import ExternalServiceError
from app.schemas.fda import (
    FDAAlert,
    FDAAlertsResponse,
    FDARecall,
    FDARecallsResponse,
)
from app.services.fda_client import fda_client

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/fda", tags=["FDA Intelligence"])


# ── Alerts ───────────────────────────────────────────────────────────────────


@router.get(
    "/alerts",
    response_model=FDAAlertsResponse,
    summary="FDA drug label alerts",
    description="Retrieve boxed warnings and safety alerts from FDA drug labels.",
)
async def get_fda_alerts(
    drug_name: str | None = Query(None, description="Filter by generic drug name"),
    limit: int = Query(10, ge=1, le=100),
) -> FDAAlertsResponse:
    settings = get_settings()
    cache_key = f"fda_alerts:{drug_name or 'all'}:limit_{limit}"

    # Try cache
    cached = await cache_manager.get(cache_key)
    if cached:
        logger.info("cache_hit", key=cache_key)
        return FDAAlertsResponse(**cached)

    logger.info("cache_miss", key=cache_key)
    try:
        labels = await fda_client.get_drug_labels(drug_name, limit=limit)
    except ExternalServiceError:
        raise HTTPException(status_code=502, detail="OpenFDA is unavailable")

    alerts: list[FDAAlert] = []
    for label in labels:
        # Extract boxed warnings if present; fall back to warnings section
        warnings = label.get("boxed_warning", label.get("warnings", [""]))
        if isinstance(warnings, list):
            warning_text = warnings[0] if warnings else ""
        else:
            warning_text = str(warnings)

        openfda = label.get("openfda", {})
        drug = (
            openfda.get("generic_name", ["Unknown"])[0]
            if openfda.get("generic_name")
            else drug_name or "Unknown"
        )
        alerts.append(
            FDAAlert(
                drug_name=drug,
                alert_type="boxed_warning" if "boxed_warning" in label else "warning",
                alert_text=warning_text[:2000],  # cap for payload sanity
                published_date=label.get("effective_time"),
            )
        )

    response_data = FDAAlertsResponse(
        query=drug_name, count=len(alerts), alerts=alerts
    )

    # Save to cache
    await cache_manager.set(cache_key, response_data.model_dump(), ttl=settings.fda_cache_ttl_seconds)
    return response_data


# ── Recalls ──────────────────────────────────────────────────────────────────


@router.get(
    "/recalls",
    response_model=FDARecallsResponse,
    summary="FDA drug recalls",
    description="Retrieve drug enforcement/recall records from FDA.",
)
async def get_fda_recalls(
    drug_name: str | None = Query(None, description="Filter by generic drug name"),
    limit: int = Query(10, ge=1, le=100),
) -> FDARecallsResponse:
    settings = get_settings()
    cache_key = f"fda_recalls:{drug_name or 'all'}:limit_{limit}"

    # Try cache
    cached = await cache_manager.get(cache_key)
    if cached:
        logger.info("cache_hit", key=cache_key)
        return FDARecallsResponse(**cached)

    logger.info("cache_miss", key=cache_key)
    try:
        records = await fda_client.get_recalls(drug_name, limit=limit)
    except ExternalServiceError:
        raise HTTPException(status_code=502, detail="OpenFDA is unavailable")

    recalls: list[FDARecall] = []
    for rec in records:
        recalls.append(
            FDARecall(
                recall_number=rec.get("recall_number", "N/A"),
                recall_class=rec.get("classification", "N/A"),
                manufacturer=rec.get("recalling_firm", "Unknown"),
                reason=rec.get("reason_for_recall", ""),
                status=rec.get("status", "Unknown"),
                distribution_pattern=rec.get("distribution_pattern"),
                date_announced=rec.get("recall_initiation_date"),
            )
        )

    response_data = FDARecallsResponse(
        query=drug_name, count=len(recalls), recalls=recalls
    )

    # Save to cache
    await cache_manager.set(cache_key, response_data.model_dump(), ttl=settings.fda_cache_ttl_seconds)
    return response_data
