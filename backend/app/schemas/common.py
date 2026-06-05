"""
Mediko Knowledge — Common / shared response schemas.
"""

from __future__ import annotations

from pydantic import BaseModel


class ErrorResponse(BaseModel):
    """Standard error envelope returned by the global exception handler."""

    success: bool = False
    error: str
    detail: str | None = None


class PaginationMeta(BaseModel):
    """Cursor-based pagination metadata (for future use)."""

    total: int
    limit: int
    offset: int
