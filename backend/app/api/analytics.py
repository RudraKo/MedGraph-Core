"""
Mediko Knowledge — Analytics Router.

Endpoints:
    GET  /api/v1/analytics/adverse-events/{drug_id}  — side-effect histogram
    GET  /api/v1/analytics/drug-classes               — drug-class distribution
"""

from __future__ import annotations

from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud import analytics as analytics_crud
from app.crud import drugs as drug_crud
from app.db.session import get_db
from app.schemas.analytics import (
    AdverseEventsResponse,
    DrugClassCount,
    DrugClassDistributionResponse,
    SideEffectBucket,
)

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/analytics", tags=["Analytics"])


# ── Adverse events histogram ─────────────────────────────────────────────────


@router.get(
    "/adverse-events/{drug_id}",
    response_model=AdverseEventsResponse,
    summary="Adverse-event distribution",
    description="Frequency histogram of side effects for the specified drug.",
)
async def adverse_event_distribution(
    drug_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> AdverseEventsResponse:
    drug = await drug_crud.get_drug_by_id(db, drug_id)
    if not drug:
        raise HTTPException(status_code=404, detail="Drug not found")

    rows = await analytics_crud.get_side_effect_distribution(db, drug_id)
    buckets = [SideEffectBucket(side_effect_name=name, count=cnt) for name, cnt in rows]
    total = sum(b.count for b in buckets)

    return AdverseEventsResponse(
        drug_id=str(drug_id),
        drug_name=drug.generic_name,
        total_events=total,
        distribution=buckets,
    )


# ── Drug-class distribution ──────────────────────────────────────────────────


@router.get(
    "/drug-classes",
    response_model=DrugClassDistributionResponse,
    summary="Drug-class distribution",
    description="Count of drugs per therapeutic class.",
)
async def drug_class_distribution(
    db: AsyncSession = Depends(get_db),
) -> DrugClassDistributionResponse:
    rows = await analytics_crud.get_drug_class_distribution(db)
    items = [DrugClassCount(drug_class=cls, count=cnt) for cls, cnt in rows]
    return DrugClassDistributionResponse(
        total_classes=len(items), distribution=items
    )
