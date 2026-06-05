"""
Mediko Knowledge — Drug Interaction Router.

Endpoints:
    GET   /api/v1/interactions/{drug_id}  — interactions for one drug
    POST  /api/v1/interactions/graph      — Cytoscape.js interaction graph
"""

from __future__ import annotations

from uuid import UUID

import structlog
from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.crud import drugs as drug_crud
from app.crud import interactions as ix_crud
from app.db.session import get_db
from app.schemas.interaction import (
    CytoscapeGraph,
    InteractionGraphRequest,
    InteractionGraphResponse,
    InteractionOut,
    DrugInteractionsResponse,
)
from app.services.drug_graph import GraphTransformer

logger = structlog.get_logger(__name__)
router = APIRouter(prefix="/interactions", tags=["Drug Interactions"])


# ── Single drug interactions ─────────────────────────────────────────────────


@router.get(
    "/{drug_id}",
    response_model=DrugInteractionsResponse,
    summary="Interactions for a drug",
    description="Returns all known drug–drug interactions involving the specified drug.",
)
async def get_drug_interactions(
    drug_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> DrugInteractionsResponse:
    drug = await drug_crud.get_drug_by_id(db, drug_id)
    if not drug:
        raise HTTPException(status_code=404, detail="Drug not found")

    interactions = await ix_crud.get_interactions_for_drug(db, drug_id)
    items = [
        InteractionOut(
            drug_a_name=ix.drug_a.generic_name,
            drug_b_name=ix.drug_b.generic_name,
            severity=ix.severity,
            explanation=ix.explanation,
        )
        for ix in interactions
    ]
    return DrugInteractionsResponse(
        drug_id=str(drug_id), count=len(items), interactions=items
    )


# ── Multi-drug interaction graph ─────────────────────────────────────────────


@router.post(
    "/graph",
    response_model=InteractionGraphResponse,
    summary="Interaction graph",
    description="Accepts a list of drug names and returns a Cytoscape.js-compatible graph.",
)
async def get_interaction_graph(
    body: InteractionGraphRequest = Body(...),
    db: AsyncSession = Depends(get_db),
) -> InteractionGraphResponse:
    if len(body.drugs) < 2:
        raise HTTPException(
            status_code=422,
            detail="At least two drug names are required to build a graph.",
        )

    # Resolve drug names → IDs
    resolved_ids: list[UUID] = []
    for name in body.drugs:
        drug = await drug_crud.get_drug_by_name(db, name)
        if drug:
            resolved_ids.append(drug.id)

    if len(resolved_ids) < 2:
        # Not enough drugs matched — return an empty graph.
        graph = GraphTransformer.to_cytoscape(body.drugs, [])
        return InteractionGraphResponse(
            data=CytoscapeGraph(**graph),
        )

    interactions = await ix_crud.get_interactions_between_drugs(db, resolved_ids)
    graph = GraphTransformer.to_cytoscape(body.drugs, interactions)
    return InteractionGraphResponse(data=CytoscapeGraph(**graph))
