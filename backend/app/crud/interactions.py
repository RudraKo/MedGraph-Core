"""
Mediko Knowledge — Drug Interaction CRUD Operations.

Queries for single-drug interactions and multi-drug interaction graphs.
"""

from __future__ import annotations

from uuid import UUID

import structlog
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.drug import DrugInteraction

logger = structlog.get_logger(__name__)


async def get_interactions_for_drug(
    db: AsyncSession, drug_id: UUID
) -> list[DrugInteraction]:
    """All interactions where the given drug is either party A or B."""
    logger.info("interaction_query_single", drug_id=str(drug_id))

    stmt = (
        select(DrugInteraction)
        .options(
            selectinload(DrugInteraction.drug_a),
            selectinload(DrugInteraction.drug_b),
        )
        .where(
            (DrugInteraction.drug_a_id == drug_id)
            | (DrugInteraction.drug_b_id == drug_id)
        )
    )
    result = await db.execute(stmt)
    interactions = list(result.scalars().all())
    logger.info(
        "interaction_query_single_complete",
        drug_id=str(drug_id),
        count=len(interactions),
    )
    return interactions


async def get_interactions_between_drugs(
    db: AsyncSession, drug_ids: list[UUID]
) -> list[DrugInteraction]:
    """All pairwise interactions among a set of drugs (for graph building)."""
    if len(drug_ids) < 2:
        return []

    logger.info("interaction_query_multi", drug_count=len(drug_ids))

    stmt = (
        select(DrugInteraction)
        .options(
            selectinload(DrugInteraction.drug_a),
            selectinload(DrugInteraction.drug_b),
        )
        .where(
            (DrugInteraction.drug_a_id.in_(drug_ids))
            & (DrugInteraction.drug_b_id.in_(drug_ids))
        )
    )
    result = await db.execute(stmt)
    interactions = list(result.scalars().all())
    logger.info("interaction_query_multi_complete", count=len(interactions))
    return interactions
