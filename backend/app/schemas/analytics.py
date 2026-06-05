"""
Mediko Knowledge — Analytics Pydantic Schemas.

DTOs for adverse-event distribution and drug-class statistics.
"""

from __future__ import annotations

from pydantic import BaseModel


class SideEffectBucket(BaseModel):
    """One bar in the adverse-event histogram."""

    side_effect_name: str
    count: int


class AdverseEventsResponse(BaseModel):
    """Envelope for ``GET /api/v1/analytics/adverse-events/{drug_id}``."""

    success: bool = True
    drug_id: str
    drug_name: str
    total_events: int = 0
    distribution: list[SideEffectBucket] = []


class DrugClassCount(BaseModel):
    """Drug-class population count."""

    drug_class: str
    count: int


class DrugClassDistributionResponse(BaseModel):
    """Envelope for ``GET /api/v1/analytics/drug-classes``."""

    success: bool = True
    total_classes: int = 0
    distribution: list[DrugClassCount] = []
