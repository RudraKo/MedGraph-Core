"""
Mediko Knowledge — Interaction Pydantic Schemas.

Covers individual interaction records and Cytoscape.js graph payloads.
"""

from __future__ import annotations

from pydantic import BaseModel


# ── Interaction line-item ────────────────────────────────────────────────────


class InteractionOut(BaseModel):
    """Single interaction between two drugs."""

    drug_a_name: str
    drug_b_name: str
    severity: str
    explanation: str

    model_config = {"from_attributes": True}


class DrugInteractionsResponse(BaseModel):
    """Envelope for ``GET /api/v1/interactions/{drug_id}``."""

    success: bool = True
    drug_id: str
    count: int = 0
    interactions: list[InteractionOut] = []


# ── Cytoscape graph ─────────────────────────────────────────────────────────


class CytoscapeNode(BaseModel):
    """Cytoscape.js node element."""

    data: dict[str, str]


class CytoscapeEdge(BaseModel):
    """Cytoscape.js edge element with severity colour mapping."""

    data: dict[str, str]


class CytoscapeGraph(BaseModel):
    """Full Cytoscape.js graph payload."""

    nodes: list[CytoscapeNode]
    edges: list[CytoscapeEdge]


class InteractionGraphRequest(BaseModel):
    """Request body for ``POST /api/v1/interactions/graph``."""

    drugs: list[str]


class InteractionGraphResponse(BaseModel):
    """Envelope for the Cytoscape graph endpoint."""

    success: bool = True
    data: CytoscapeGraph
