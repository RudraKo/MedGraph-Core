"""
Mediko Knowledge — Drug Intelligence Router.

Endpoints:
    GET  /api/v1/drugs/search?q=...&limit=10  — fuzzy search
    GET  /api/v1/drugs/{drug_id}               — full profile
    GET  /api/v1/drugs/{drug_id}/side-effects  — side-effect breakdown
    GET  /api/v1/drugs                         — paginated listing
"""

from __future__ import annotations

from uuid import UUID

import structlog
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.cache import cache_manager
from app.crud import drugs as drug_crud
from app.db.session import get_db
from app.schemas.drug import (
    DrugProfileOut,
    DrugProfileResponse,
    DrugSearchResponse,
    DrugSearchResult,
    DrugSideEffectsResponse,
    SideEffectOut,
)

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/drugs", tags=["Drug Intelligence"])


# ── Search ───────────────────────────────────────────────────────────────────


@router.get(
    "/search",
    response_model=DrugSearchResponse,
    summary="Fuzzy drug search",
    description="Typo-tolerant search over generic and brand names using pg_trgm.",
)
async def search_drugs(
    q: str = Query(..., min_length=1, max_length=255, description="Search query"),
    limit: int = Query(10, ge=1, le=100, description="Max results"),
    db: AsyncSession = Depends(get_db),
) -> DrugSearchResponse:
    settings = get_settings()
    rows = await drug_crud.search_drugs(
        db, q, limit=limit, min_score=settings.search_min_score
    )
    results = [
        DrugSearchResult(
            id=drug.id,
            brand_name=drug.brand_name,
            generic_name=drug.generic_name,
            drug_class=drug.drug_class,
            match_score=round(score, 3),
        )
        for drug, score in rows
    ]
    return DrugSearchResponse(query=q, count=len(results), results=results)


# ── Profile ──────────────────────────────────────────────────────────────────


@router.get(
    "/{drug_id}",
    response_model=DrugProfileResponse,
    summary="Drug profile",
    description="Full drug profile including compositions and side effects.",
)
async def get_drug_profile(
    drug_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> DrugProfileResponse:
    settings = get_settings()
    cache_key = f"drug_profile:{drug_id}"
    
    # Try cache
    cached = await cache_manager.get(cache_key)
    if cached:
        logger.info("cache_hit", key=cache_key)
        return DrugProfileResponse(**cached)
        
    logger.info("cache_miss", key=cache_key)
    drug = await drug_crud.get_drug_by_id(db, drug_id)
    if not drug:
        raise HTTPException(status_code=404, detail="Drug not found")
        
    response_data = DrugProfileResponse(data=DrugProfileOut.model_validate(drug))
    
    # Save cache
    await cache_manager.set(
        cache_key, 
        response_data.model_dump(), 
        ttl=settings.cache_ttl_seconds
    )
    return response_data


# ── Side Effects ─────────────────────────────────────────────────────────────


@router.get(
    "/{drug_id}/side-effects",
    response_model=DrugSideEffectsResponse,
    summary="Drug side effects",
    description="Adverse reactions reported for the given drug.",
)
async def get_drug_side_effects(
    drug_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> DrugSideEffectsResponse:
    drug = await drug_crud.get_drug_by_id(db, drug_id)
    if not drug:
        raise HTTPException(status_code=404, detail="Drug not found")
    effects = [SideEffectOut.model_validate(se) for se in drug.side_effects]
    return DrugSideEffectsResponse(
        drug_id=str(drug_id),
        count=len(effects),
        side_effects=effects,
    )


# ── Listing ──────────────────────────────────────────────────────────────────


@router.get(
    "",
    summary="List drugs",
    description="Paginated alphabetical drug listing.",
)
async def list_drugs(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
) -> dict:
    drugs = await drug_crud.list_drugs(db, limit=limit, offset=offset)
    total = await drug_crud.count_drugs(db)
    return {
        "success": True,
        "count": total,
        "limit": limit,
        "offset": offset,
        "drugs": [
            {
                "id": str(d.id),
                "brand_name": d.brand_name,
                "generic_name": d.generic_name,
                "drug_class": d.drug_class,
                "match_score": 1.0,
            }
            for d in drugs
        ],
    }
