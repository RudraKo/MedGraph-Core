"""
Mediko Knowledge — Analytics API Tests.

Validates adverse-event distribution and drug-class distribution endpoints.
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

from tests.conftest import SAMPLE_DRUG_ID


class TestAdverseEvents:
    """GET /api/v1/analytics/adverse-events/{drug_id}"""

    def test_adverse_events_success(self, client, mock_db, sample_drug):
        """Returns a histogram of side effects for a valid drug."""
        # First call: get_drug_by_id → Drug
        # Second call: get_side_effect_distribution → [(name, count)]
        call_count = 0

        async def mock_execute(stmt):
            nonlocal call_count
            call_count += 1
            result = MagicMock()
            if call_count == 1:
                result.scalar_one_or_none.return_value = sample_drug
            else:
                result.all.return_value = [
                    ("Nausea", 42),
                    ("Headache", 15),
                    ("Dizziness", 3),
                ]
            return result

        mock_db.execute = AsyncMock(side_effect=mock_execute)

        resp = client.get(f"/api/v1/analytics/adverse-events/{SAMPLE_DRUG_ID}")
        assert resp.status_code == 200

        body = resp.json()
        assert body["total_events"] == 60
        assert body["drug_name"] == "Acetaminophen"
        assert len(body["distribution"]) == 3

    def test_adverse_events_drug_not_found(self, client, mock_db):
        """Returns 404 when the drug doesn't exist."""
        mock_result = MagicMock()
        mock_result.scalar_one_or_none.return_value = None
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get(f"/api/v1/analytics/adverse-events/{SAMPLE_DRUG_ID}")
        assert resp.status_code == 404


class TestDrugClassDistribution:
    """GET /api/v1/analytics/drug-classes"""

    def test_drug_class_distribution(self, client, mock_db):
        """Returns class-level aggregation."""
        mock_result = MagicMock()
        mock_result.all.return_value = [
            ("Analgesic", 120),
            ("NSAID", 85),
            ("Antibiotic", 60),
        ]
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get("/api/v1/analytics/drug-classes")
        assert resp.status_code == 200

        body = resp.json()
        assert body["total_classes"] == 3
        assert body["distribution"][0]["drug_class"] == "Analgesic"
