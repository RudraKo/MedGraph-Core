import pytest
from unittest.mock import AsyncMock, patch, MagicMock
import uuid

from app.services.mediko_client import MedikoClient
from app.services.graph.resolver import DrugResolver

@pytest.mark.asyncio
async def test_mediko_client_search_success():
    client = MedikoClient(base_url="http://mock-mediko")
    mock_response = {
        "query": "aspirin",
        "count": 1,
        "results": [
            {
                "id": str(uuid.uuid4()),
                "brand_name": "Bayer Aspirin",
                "generic_name": "Aspirin",
                "drug_class": "NSAID"
            }
        ]
    }

    with patch("httpx.AsyncClient.get") as mock_get:
        mock_response_obj = MagicMock()
        mock_response_obj.status_code = 200
        mock_response_obj.json.return_value = mock_response
        mock_get.return_value = mock_response_obj

        results = await client.search_drugs("aspirin")
        assert len(results) == 1
        assert results[0]["generic_name"] == "Aspirin"

@pytest.mark.asyncio
async def test_mediko_client_search_network_failure():
    client = MedikoClient(base_url="http://mock-mediko")

    with patch("httpx.AsyncClient.get", side_effect=Exception("Connection refused")):
        results = await client.search_drugs("aspirin")
        assert results == []

@pytest.mark.asyncio
async def test_drug_resolver_successful_match():
    mock_client = AsyncMock(spec=MedikoClient)
    drug_id = str(uuid.uuid4())
    mock_client.search_drugs.return_value = [
        {
            "id": drug_id,
            "brand_name": "Bayer Aspirin",
            "generic_name": "Aspirin",
            "drug_class": "NSAID"
        }
    ]

    resolver = DrugResolver(mediko_client=mock_client)
    # Target "aspirin 50mg" -> should fuzzy match "Aspirin"
    result = await resolver.resolve_drug("aspirin 50mg")
    
    assert result is not None
    assert result["generic_name"] == "Aspirin"
    assert result["id"] == drug_id
    assert result["confidence"] > 0.8

@pytest.mark.asyncio
async def test_drug_resolver_no_match():
    mock_client = AsyncMock(spec=MedikoClient)
    mock_client.search_drugs.return_value = [
        {
            "id": str(uuid.uuid4()),
            "brand_name": "Bayer Aspirin",
            "generic_name": "Aspirin",
            "drug_class": "NSAID"
        }
    ]

    resolver = DrugResolver(mediko_client=mock_client)
    # Target "metformin" -> shouldn't match "Aspirin"
    result = await resolver.resolve_drug("metformin")
    assert result is None
