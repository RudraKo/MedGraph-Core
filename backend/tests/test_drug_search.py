"""
Mediko Knowledge — Drug Search API Tests.

Validates:
* Successful search returns structured results
* Empty search returns empty list
* Query validation rejects blank input
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

from tests.conftest import SAMPLE_DRUG_ID


class TestDrugSearch:
    """GET /api/v1/drugs/search?q=..."""

    def test_search_returns_results(self, client, mock_db, sample_drug):
        """When pg_trgm finds matches, the API returns scored results."""
        # Mock the execute() chain: result.all() → [(Drug, score)]
        mock_result = MagicMock()
        mock_result.all.return_value = [(sample_drug, 0.85)]
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get("/api/v1/drugs/search", params={"q": "aceta"})
        assert resp.status_code == 200

        body = resp.json()
        assert body["success"] is True
        assert body["count"] == 1
        assert body["results"][0]["generic_name"] == "Acetaminophen"
        assert body["results"][0]["match_score"] == 0.85

    def test_search_empty_results(self, client, mock_db):
        """When nothing matches, the API returns an empty list — not a 404."""
        mock_result = MagicMock()
        mock_result.all.return_value = []
        mock_db.execute = AsyncMock(return_value=mock_result)

        resp = client.get("/api/v1/drugs/search", params={"q": "zzz_nonexistent"})
        assert resp.status_code == 200

        body = resp.json()
        assert body["results"] == []
        assert body["count"] == 0

    def test_search_validation_rejects_empty_query(self, client):
        """FastAPI validation should reject an empty query string."""
        resp = client.get("/api/v1/drugs/search", params={"q": ""})
        assert resp.status_code == 422
