"""
Mediko Knowledge — Drug Profile API Tests.

Validates:
* Profile endpoint returns full drug with compositions and side effects
* Side-effects endpoint returns the correct breakdown
* 404 when drug does not exist
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

from tests.conftest import SAMPLE_DRUG_ID


class TestDrugProfile:
    """GET /api/v1/drugs/{drug_id}"""

    def test_get_profile_success(self, client, mock_db, sample_drug):
        """Returns a full profile including compositions and side effects."""
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = sample_drug
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get(f"/api/v1/drugs/{SAMPLE_DRUG_ID}")
        assert resp.status_code == 200

        data = resp.json()["data"]
        assert data["generic_name"] == "Acetaminophen"
        assert data["brand_name"] == "Tylenol"
        assert len(data["compositions"]) == 1
        assert data["compositions"][0]["component_name"] == "Acetaminophen"
        assert len(data["side_effects"]) == 2

    def test_get_profile_not_found(self, client, mock_db):
        """Returns 404 for a non-existent drug ID."""
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get(f"/api/v1/drugs/{SAMPLE_DRUG_ID}")
        assert resp.status_code == 404


class TestDrugSideEffects:
    """GET /api/v1/drugs/{drug_id}/side-effects"""

    def test_side_effects_success(self, client, mock_db, sample_drug):
        """Returns the side-effect list with count."""
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = sample_drug
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get(f"/api/v1/drugs/{SAMPLE_DRUG_ID}/side-effects")
        assert resp.status_code == 200

        body = resp.json()
        assert body["count"] == 2
        names = {se["side_effect_name"] for se in body["side_effects"]}
        assert "Nausea" in names
        assert "Headache" in names
