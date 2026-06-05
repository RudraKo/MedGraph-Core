from typing import List, Dict, Any, Optional
from rapidfuzz import process, fuzz
from app.services.mediko_client import MedikoClient
import structlog

logger = structlog.get_logger(__name__)

class DrugResolver:
    def __init__(self, mediko_client: Optional[MedikoClient] = None, threshold: float = 0.65):
        self.client = mediko_client or MedikoClient()
        self.threshold = threshold

    async def resolve_drug(self, query: str) -> Optional[Dict[str, Any]]:
        """
        Queries Mediko Search API and matches using RapidFuzz.
        Returns the standard resolved drug object or None.
        """
        clean_query = query.strip() if query else ""
        if not clean_query:
            return None

        # 1. Query candidates from Mediko Knowledge search API
        candidates = await self.client.search_drugs(clean_query, limit=10)
        if not candidates:
            logger.warning("drug_resolver_no_candidates", query=clean_query)
            return None

        # 2. Map candidate names to standard candidate details
        choices = {}
        for c in candidates:
            if c.get("generic_name"):
                choices[c["generic_name"].upper()] = c
            if c.get("brand_name"):
                choices[c["brand_name"].upper()] = c

        if not choices:
            return None

        # 3. Match clean query against mapping keys
        match_result = process.extractOne(
            query=clean_query.upper(),
            choices=list(choices.keys()),
            scorer=fuzz.partial_ratio
        )
        if not match_result:
            return None

        best_key, score, _ = match_result
        normalized_score = score / 100.0

        if normalized_score >= self.threshold:
            resolved_info = choices[best_key]
            logger.info("drug_resolved", query=clean_query, matched=best_key, score=normalized_score)
            return {
                "id": str(resolved_info.get("id")),
                "brand_name": resolved_info.get("brand_name"),
                "generic_name": resolved_info.get("generic_name"),
                "drug_class": resolved_info.get("drug_class"),
                "confidence": normalized_score
            }

        logger.warning("drug_resolution_low_confidence", query=clean_query, best_key=best_key, score=normalized_score)
        return None
