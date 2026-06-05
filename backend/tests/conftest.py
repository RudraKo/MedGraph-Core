"""
Mediko Knowledge — Test Configuration.

Provides:
* ``mock_db``   — an ``AsyncMock`` that mimics ``AsyncSession``
* ``client``    — a ``TestClient`` wired to the FastAPI app with DB overridden
* ``sample_drug`` — a pre-built ``Drug`` ORM object for reuse
"""

from __future__ import annotations

import uuid
from unittest.mock import AsyncMock

import pytest
from fastapi.testclient import TestClient

from app.db.session import get_db
from app.models.drug import Drug, DrugComposition, DrugSideEffect, DrugInteraction


# ── Fixtures ─────────────────────────────────────────────────────────────────


SAMPLE_DRUG_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
SAMPLE_DRUG_B_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")


@pytest.fixture()
def sample_drug() -> Drug:
    """A fully-populated Drug instance for test assertions."""
    drug = Drug(
        id=SAMPLE_DRUG_ID,
        brand_name="Tylenol",
        generic_name="Acetaminophen",
        drug_class="Analgesic",
        ndc_code="50580-0496",
        rxcui="161",
    )
    drug.compositions = [
        DrugComposition(
            id=uuid.uuid4(),
            parent_drug_id=SAMPLE_DRUG_ID,
            component_name="Acetaminophen",
            amount=500.0,
            unit="mg",
        ),
    ]
    drug.side_effects = [
        DrugSideEffect(
            id=uuid.uuid4(),
            drug_id=SAMPLE_DRUG_ID,
            side_effect_name="Nausea",
            frequency="common",
        ),
        DrugSideEffect(
            id=uuid.uuid4(),
            drug_id=SAMPLE_DRUG_ID,
            side_effect_name="Headache",
            frequency="rare",
        ),
    ]
    return drug


@pytest.fixture()
def sample_drug_b() -> Drug:
    """Secondary drug for interaction tests."""
    return Drug(
        id=SAMPLE_DRUG_B_ID,
        brand_name="Advil",
        generic_name="Ibuprofen",
        drug_class="NSAID",
    )


@pytest.fixture()
def sample_interaction(sample_drug: Drug, sample_drug_b: Drug) -> DrugInteraction:
    """A pre-built interaction between Acetaminophen and Ibuprofen."""
    ix = DrugInteraction(
        id=uuid.uuid4(),
        drug_a_id=sample_drug.id,
        drug_b_id=sample_drug_b.id,
        severity="moderate",
        explanation="Concurrent use may increase risk of GI bleeding.",
    )
    ix.drug_a = sample_drug
    ix.drug_b = sample_drug_b
    return ix


@pytest.fixture()
def mock_db() -> AsyncMock:
    """AsyncSession mock — callers configure `.execute().return_value` per-test."""
    return AsyncMock()


@pytest.fixture()
def client(mock_db: AsyncMock) -> TestClient:
    """FastAPI TestClient with the DB dependency overridden to ``mock_db``."""
    from main import app

    app.dependency_overrides[get_db] = lambda: mock_db
    yield TestClient(app)
    app.dependency_overrides.clear()
