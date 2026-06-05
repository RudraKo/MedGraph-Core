"""
Mediko Knowledge — FDA Pydantic Schemas.

DTOs for OpenFDA label alerts and drug enforcement recalls.
"""

from __future__ import annotations

from pydantic import BaseModel


class FDAAlert(BaseModel):
    """A single FDA drug label alert/warning."""

    drug_name: str
    alert_type: str
    alert_text: str
    published_date: str | None = None


class FDAAlertsResponse(BaseModel):
    """Envelope for ``GET /api/v1/fda/alerts``."""

    success: bool = True
    query: str | None = None
    count: int = 0
    alerts: list[FDAAlert] = []


class FDARecall(BaseModel):
    """A single FDA drug enforcement/recall record."""

    recall_number: str
    recall_class: str
    manufacturer: str
    reason: str
    status: str
    distribution_pattern: str | None = None
    date_announced: str | None = None


class FDARecallsResponse(BaseModel):
    """Envelope for ``GET /api/v1/fda/recalls``."""

    success: bool = True
    query: str | None = None
    count: int = 0
    recalls: list[FDARecall] = []
