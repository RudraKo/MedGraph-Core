import httpx
from typing import List, Dict, Any, Optional
import structlog
from app.core.config import get_settings

logger = structlog.get_logger(__name__)

class MedikoClient:
    def __init__(self, base_url: Optional[str] = None):
        settings = get_settings()
        self.base_url = base_url or settings.mediko_base_url
        self.timeout = 5.0

    async def search_drugs(self, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        url = f"{self.base_url}/api/v1/drugs/search"
        params = {"q": query, "limit": limit}
        logger.info("mediko_client_search_drugs", url=url, query=query)
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(url, params=params)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("results") or []
                logger.warning("mediko_client_search_drugs_failed", status_code=response.status_code)
                return []
        except Exception as exc:
            logger.exception("mediko_client_search_drugs_exception", error=str(exc))
            return []

    async def get_interaction_graph(self, drugs: List[str]) -> Dict[str, Any]:
        url = f"{self.base_url}/api/v1/interactions/graph"
        payload = {"drugs": drugs}
        logger.info("mediko_client_get_interaction_graph", url=url, drugs=drugs)
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(url, json=payload)
                if response.status_code == 200:
                    return response.json()
                logger.warning("mediko_client_get_interactions_failed", status_code=response.status_code)
                return {"data": {"elements": []}}
        except Exception as exc:
            logger.exception("mediko_client_get_interactions_exception", error=str(exc))
            return {"data": {"elements": []}}
