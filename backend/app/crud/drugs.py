"""
Mediko Knowledge — Drug CRUD Operations.

All database queries for the Drug entity: fuzzy search, lookup-by-id,
lookup-by-name, and paginated listing.

Search uses PostgreSQL ``pg_trgm`` ``similarity()`` for typo-tolerant,
ranked results.
"""

from __future__ import annotations

from uuid import UUID

import structlog
from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.drug import Drug

logger = structlog.get_logger(__name__)


async def search_drugs(
    db: AsyncSession,
    query: str,
    *,
    limit: int = 10,
    min_score: float = 0.3,
) -> list[tuple[Drug, float]]:
    """Fuzzy-search drugs by generic or brand name using pg_trgm.

    Returns a list of ``(Drug, score)`` tuples ordered by descending
    similarity score.
    """
    logger.info("drug_search", query=query, limit=limit, min_score=min_score)

    score_expr = func.greatest(
        func.similarity(Drug.generic_name, query),
        func.similarity(Drug.brand_name, query),
    ).label("score")

    stmt = (
        select(Drug, score_expr)
        .where(
            (func.similarity(Drug.generic_name, query) > min_score)
            | (func.similarity(Drug.brand_name, query) > min_score)
        )
        .order_by(text("score DESC"))
        .limit(limit)
    )

    result = await db.execute(stmt)
    rows = result.all()
    logger.info("drug_search_complete", query=query, hits=len(rows))
    return [(row[0], float(row[1])) for row in rows]


async def get_drug_by_id(db: AsyncSession, drug_id: UUID) -> Drug | None:
    """Retrieve a single drug by primary key (eagerly loads compositions & side-effects)."""
    stmt = select(Drug).where(Drug.id == drug_id)
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def get_drug_by_name(db: AsyncSession, name: str) -> Drug | None:
    """Case-insensitive exact match on generic_name."""
    stmt = select(Drug).where(func.upper(Drug.generic_name) == name.upper())
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def list_drugs(
    db: AsyncSession,
    *,
    limit: int = 20,
    offset: int = 0,
) -> list[Drug]:
    """Paginated listing of all drugs ordered alphabetically."""
    stmt = (
        select(Drug)
        .order_by(Drug.generic_name)
        .limit(limit)
        .offset(offset)
    )
    result = await db.execute(stmt)
    return list(result.scalars().all())


async def count_drugs(db: AsyncSession) -> int:
    """Total number of drugs in the database."""
    stmt = select(func.count()).select_from(Drug)
    result = await db.execute(stmt)
    return result.scalar_one()
