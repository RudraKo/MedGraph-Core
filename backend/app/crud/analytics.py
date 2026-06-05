"""
Mediko Knowledge — Analytics CRUD Operations.

Aggregation queries for adverse-event distributions, drug-class
statistics, and interaction severity breakdowns.
"""

from __future__ import annotations

from uuid import UUID

import structlog
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.drug import Drug, DrugSideEffect

logger = structlog.get_logger(__name__)


async def get_side_effect_distribution(
    db: AsyncSession, drug_id: UUID
) -> list[tuple[str, int]]:
    """Histogram of side-effect names for a single drug, ordered by frequency."""
    logger.info("analytics_se_distribution", drug_id=str(drug_id))

    stmt = (
        select(
            DrugSideEffect.side_effect_name,
            func.count().label("cnt"),
        )
        .where(DrugSideEffect.drug_id == drug_id)
        .group_by(DrugSideEffect.side_effect_name)
        .order_by(text("cnt DESC"))
    )

    result = await db.execute(stmt)
    rows = [(row[0], row[1]) for row in result.all()]
    logger.info("analytics_se_distribution_complete", buckets=len(rows))
    return rows


async def get_drug_class_distribution(
    db: AsyncSession,
) -> list[tuple[str, int]]:
    """Count of drugs per drug_class, descending."""
    logger.info("analytics_drug_class_distribution")

    stmt = (
        select(
            Drug.drug_class,
            func.count().label("cnt"),
        )
        .where(Drug.drug_class.isnot(None))
        .group_by(Drug.drug_class)
        .order_by(text("cnt DESC"))
    )

    result = await db.execute(stmt)
    rows = [(row[0], row[1]) for row in result.all()]
    logger.info("analytics_drug_class_complete", classes=len(rows))
    return rows
