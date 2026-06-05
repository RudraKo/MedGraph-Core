"""
Mediko Knowledge — OpenFDA HTTP Client.

Async wrapper around the public FDA APIs for:
* Drug label warnings (``/drug/label.json``)
* Drug enforcement / recalls (``/drug/enforcement.json``)

Handles timeouts, HTTP errors, and structured logging.  Responses are
returned as raw dicts; the API layer maps them to Pydantic schemas.
"""

from __future__ import annotations

import structlog
import httpx

from app.core.config import get_settings
from app.core.exceptions import ExternalServiceError

logger = structlog.get_logger(__name__)


class FDAClient:
    """Stateless async client for the openFDA REST API."""

    def __init__(self) -> None:
        settings = get_settings()
        self.base_url = settings.openfda_base_url
        self.api_key = settings.openfda_api_key
        self.timeout = settings.openfda_timeout_seconds
        self._client: httpx.AsyncClient | None = None

    def _get_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(timeout=self.timeout)
        return self._client

    async def close(self) -> None:
        """Close connection pools."""
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    # ── Internal ─────────────────────────────────────────────────────────

    def _base_params(self) -> dict[str, str]:
        params: dict[str, str] = {}
        if self.api_key:
            params["api_key"] = self.api_key
        return params

    async def _get(self, path: str, params: dict[str, str]) -> dict:
        """Execute a GET request against openFDA; raise on failure."""
        url = f"{self.base_url}{path}"
        all_params = {**self._base_params(), **params}

        logger.info("fda_request", url=url, params=all_params)
        try:
            client = self._get_client()
            resp = await client.get(url, params=all_params)
            resp.raise_for_status()
            data = resp.json()
            logger.info(
                "fda_response",
                url=url,
                status=resp.status_code,
                result_count=len(data.get("results", [])),
            )
            return data
        except httpx.TimeoutException:
            logger.error("fda_timeout", url=url)
            raise ExternalServiceError("OpenFDA", "Request timed out")
        except httpx.HTTPStatusError as exc:
            logger.error(
                "fda_http_error",
                url=url,
                status=exc.response.status_code,
            )
            # FDA returns 404 when zero results — treat as empty, not error
            if exc.response.status_code == 404:
                return {"results": []}
            raise ExternalServiceError(
                "OpenFDA", f"HTTP {exc.response.status_code}"
            )
        except httpx.HTTPError as exc:
            logger.error("fda_network_error", url=url, error=str(exc))
            raise ExternalServiceError("OpenFDA", str(exc))

    # ── Public API ───────────────────────────────────────────────────────

    async def get_drug_labels(
        self,
        drug_name: str | None = None,
        *,
        limit: int = 10,
    ) -> list[dict]:
        """Fetch drug label records, optionally filtered by generic name."""
        params: dict[str, str] = {"limit": str(limit)}
        if drug_name:
            params["search"] = f'openfda.generic_name:"{drug_name}"'

        data = await self._get("/drug/label.json", params)
        return data.get("results", [])

    async def get_recalls(
        self,
        drug_name: str | None = None,
        *,
        limit: int = 10,
    ) -> list[dict]:
        """Fetch drug enforcement / recall records."""
        params: dict[str, str] = {"limit": str(limit)}
        if drug_name:
            params["search"] = f'openfda.generic_name:"{drug_name}"'

        data = await self._get("/drug/enforcement.json", params)
        return data.get("results", [])


# Module-level singleton (stateless, safe to reuse across requests).
fda_client = FDAClient()
