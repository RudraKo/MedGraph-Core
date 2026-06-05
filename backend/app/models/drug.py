"""
Mediko Knowledge — Drug Domain ORM Models.

Tables
------
* **drugs**              – core drug entity (brand/generic names, class, codes)
* **drug_compositions**  – active ingredients per drug
* **drug_interactions**  – pairwise drug–drug interactions with severity
* **drug_side_effects**  – MedDRA-coded adverse reactions

PostgreSQL-specific features
----------------------------
* ``pg_trgm`` GIN indexes on ``brand_name`` and ``generic_name`` enable
  sub-millisecond fuzzy search via ``similarity()``.
* A ``CHECK`` constraint limits ``severity`` to a closed enumeration.
"""

from __future__ import annotations

import uuid

from sqlalchemy import (
    CheckConstraint,
    Column,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.base import Base


# ──────────────────────────────────────────────────────────────────────────────
# Drugs
# ──────────────────────────────────────────────────────────────────────────────


class Drug(Base):
    """Core drug entity — one row per brand/generic combination."""

    __tablename__ = "drugs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    brand_name = Column(String(255), nullable=False, index=True)
    generic_name = Column(String(255), nullable=False, index=True)
    drug_class = Column(String(150), nullable=True)
    ndc_code = Column(String(50), nullable=True)
    rxcui = Column(String(50), nullable=True)

    # Relationships ──────────────────────────────────────────────────────
    compositions = relationship(
        "DrugComposition",
        back_populates="drug",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    side_effects = relationship(
        "DrugSideEffect",
        back_populates="drug",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    __table_args__ = (
        # pg_trgm fuzzy-search indexes (require CREATE EXTENSION pg_trgm)
        Index(
            "idx_drugs_generic_trgm",
            "generic_name",
            postgresql_using="gin",
            postgresql_ops={"generic_name": "gin_trgm_ops"},
        ),
        Index(
            "idx_drugs_brand_trgm",
            "brand_name",
            postgresql_using="gin",
            postgresql_ops={"brand_name": "gin_trgm_ops"},
        ),
    )

    def __repr__(self) -> str:
        return f"<Drug {self.generic_name!r} ({self.brand_name!r})>"


# ──────────────────────────────────────────────────────────────────────────────
# Compositions
# ──────────────────────────────────────────────────────────────────────────────


class DrugComposition(Base):
    """Active ingredient component belonging to a parent drug."""

    __tablename__ = "drug_compositions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    parent_drug_id = Column(
        UUID(as_uuid=True),
        ForeignKey("drugs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    component_name = Column(String(255), nullable=False)
    amount = Column(Numeric(10, 4), nullable=True)
    unit = Column(String(20), nullable=True)

    drug = relationship("Drug", back_populates="compositions")

    def __repr__(self) -> str:
        return f"<DrugComposition {self.component_name!r}>"


# ──────────────────────────────────────────────────────────────────────────────
# Interactions
# ──────────────────────────────────────────────────────────────────────────────


class DrugInteraction(Base):
    """Pairwise drug–drug interaction between two distinct drugs."""

    __tablename__ = "drug_interactions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    drug_a_id = Column(
        UUID(as_uuid=True),
        ForeignKey("drugs.id", ondelete="CASCADE"),
        nullable=False,
    )
    drug_b_id = Column(
        UUID(as_uuid=True),
        ForeignKey("drugs.id", ondelete="CASCADE"),
        nullable=False,
    )
    severity = Column(String(50), nullable=False)
    explanation = Column(Text, nullable=False)
    evidence_source = Column(String(150), nullable=True)

    drug_a = relationship("Drug", foreign_keys=[drug_a_id])
    drug_b = relationship("Drug", foreign_keys=[drug_b_id])

    __table_args__ = (
        CheckConstraint(
            "severity IN ('mild', 'moderate', 'severe', 'contraindicated')",
            name="ck_interaction_severity",
        ),
        Index("idx_interaction_pair", "drug_a_id", "drug_b_id", unique=True),
    )

    def __repr__(self) -> str:
        return f"<DrugInteraction {self.severity!r}>"


# ──────────────────────────────────────────────────────────────────────────────
# Side Effects
# ──────────────────────────────────────────────────────────────────────────────


class DrugSideEffect(Base):
    """Adverse reaction for a drug, optionally coded with MedDRA terms."""

    __tablename__ = "drug_side_effects"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    drug_id = Column(
        UUID(as_uuid=True),
        ForeignKey("drugs.id", ondelete="CASCADE"),
        nullable=False,
    )
    side_effect_name = Column(String(255), nullable=False)
    frequency = Column(String(50), nullable=True)

    drug = relationship("Drug", back_populates="side_effects")

    __table_args__ = (
        Index("idx_se_lookup", "drug_id", "side_effect_name"),
    )

    def __repr__(self) -> str:
        return f"<DrugSideEffect {self.side_effect_name!r}>"
