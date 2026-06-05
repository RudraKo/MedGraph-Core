"""
Mediko Knowledge — SQLAlchemy Declarative Base.

All ORM models inherit from this base.
"""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Root declarative base for every Mediko Knowledge ORM model."""

    pass
