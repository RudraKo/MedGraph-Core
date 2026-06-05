"""
Mediko Knowledge — FDA Service Tests.

Tests the OpenFDA HTTP client with mocked httpx responses.
Tests the FDA API router with mocked FDA client.
"""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock, patch

import pytest


class TestFDAClient:
    """Unit tests for app.services.fda_client.FDAClient."""

    @pytest.mark.asyncio
    async def test_get_drug_labels_success(self):
        """Happy path: FDA returns label data."""
        from app.services.fda_client import FDAClient

        # httpx.Response methods (json, raise_for_status) are synchronous
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "results": [
                {
                    "openfda": {"generic_name": ["Acetaminophen"]},
                    "boxed_warning": ["Risk of liver damage"],
                    "effective_time": "20240101",
                }
            ]
        }

        with patch("app.services.fda_client.httpx.AsyncClient") as MockClient:
            MockClient.return_value.get = AsyncMock(return_value=mock_response)
            MockClient.return_value.aclose = AsyncMock()

            client = FDAClient()
            results = await client.get_drug_labels("Acetaminophen", limit=1)

        assert len(results) == 1
        assert results[0]["openfda"]["generic_name"][0] == "Acetaminophen"

    @pytest.mark.asyncio
    async def test_get_drug_labels_404_returns_empty(self):
        """FDA returns 404 when zero results — client should return []."""
        from app.services.fda_client import FDAClient
        import httpx

        mock_response = MagicMock()
        mock_response.status_code = 404

        http_error = httpx.HTTPStatusError(
            "Not Found", request=MagicMock(), response=mock_response
        )
        mock_response.raise_for_status.side_effect = http_error

        with patch("app.services.fda_client.httpx.AsyncClient") as MockClient:
            MockClient.return_value.get = AsyncMock(return_value=mock_response)
            MockClient.return_value.aclose = AsyncMock()

            client = FDAClient()
            results = await client.get_drug_labels("Nonexistent")

        assert results == []


class TestFDARouter:
    """Integration tests for /api/v1/fda/* via TestClient."""

    def test_alerts_endpoint_success(self, client):
        """Alerts endpoint returns structured data."""
        mock_labels = [
            {
                "openfda": {"generic_name": ["Acetaminophen"]},
                "boxed_warning": ["Hepatotoxicity risk"],
                "effective_time": "20240101",
            }
        ]
        with patch(
            "app.api.fda.fda_client.get_drug_labels",
            new_callable=AsyncMock,
            return_value=mock_labels,
        ):
            resp = client.get("/api/v1/fda/alerts", params={"drug_name": "Acetaminophen"})

        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert body["count"] == 1
        assert "Hepatotoxicity" in body["alerts"][0]["alert_text"]

    def test_recalls_endpoint_success(self, client):
        """Recalls endpoint returns structured data."""
        mock_records = [
            {
                "recall_number": "D-0001-2024",
                "classification": "Class I",
                "recalling_firm": "PharmaCorp",
                "reason_for_recall": "Contamination detected",
                "status": "Ongoing",
            }
        ]
        with patch(
            "app.api.fda.fda_client.get_recalls",
            new_callable=AsyncMock,
            return_value=mock_records,
        ):
            resp = client.get("/api/v1/fda/recalls")

        assert resp.status_code == 200
        body = resp.json()
        assert body["recalls"][0]["recall_number"] == "D-0001-2024"
