"""
Mediko Knowledge — Drug Pydantic Schemas.

Defines request/response DTOs for drug search, drug profiles,
compositions, and side effects.
"""

from __future__ import annotations

from uuid import UUID

from pydantic import BaseModel, Field


# ── Building blocks ──────────────────────────────────────────────────────────


class CompositionOut(BaseModel):
    """Active ingredient component within a drug profile."""

    component_name: str
    amount: float | None = None
    unit: str | None = None

    model_config = {"from_attributes": True}


class SideEffectOut(BaseModel):
    """Adverse-reaction line item."""

    side_effect_name: str
    frequency: str | None = None

    model_config = {"from_attributes": True}


# ── Search ───────────────────────────────────────────────────────────────────


class DrugSearchResult(BaseModel):
    """A single search hit returned by the fuzzy-match endpoint."""

    id: UUID
    brand_name: str
    generic_name: str
    drug_class: str | None = None
    match_score: float = Field(
        ..., ge=0.0, le=1.0, description="pg_trgm similarity score"
    )

    model_config = {"from_attributes": True}


class DrugSearchResponse(BaseModel):
    """Envelope for ``GET /api/v1/drugs/search``."""

    success: bool = True
    query: str
    count: int = 0
    results: list[DrugSearchResult] = []


# ── Profile ──────────────────────────────────────────────────────────────────


class DrugProfileOut(BaseModel):
    """Full drug profile with compositions and side-effect breakdown."""

    id: UUID
    brand_name: str
    generic_name: str
    drug_class: str | None = None
    ndc_code: str | None = None
    rxcui: str | None = None
    compositions: list[CompositionOut] = []
    side_effects: list[SideEffectOut] = []

    model_config = {"from_attributes": True}


class DrugProfileResponse(BaseModel):
    """Envelope for ``GET /api/v1/drugs/{drug_id}``."""

    success: bool = True
    data: DrugProfileOut


# ── Side Effects dedicated endpoint ──────────────────────────────────────────


class DrugSideEffectsResponse(BaseModel):
    """Envelope for ``GET /api/v1/drugs/{drug_id}/side-effects``."""

    success: bool = True
    drug_id: str
    count: int = 0
    side_effects: list[SideEffectOut] = []
