import pytest
from unittest.mock import AsyncMock
import networkx as nx
import math

from app.services.graph.networkx_engine import NetworkXEngine
from app.services.mediko_client import MedikoClient

@pytest.mark.asyncio
async def test_build_graph_success():
    mock_client = AsyncMock(spec=MedikoClient)
    # Mocking the POST /interactions/graph response
    mock_client.get_interaction_graph.return_value = {
        "success": True,
        "data": {
            "nodes": [
                {"data": {"id": "ASPIRIN", "label": "Aspirin"}},
                {"data": {"id": "WARFARIN", "label": "Warfarin"}},
                {"data": {"id": "METFORMIN", "label": "Metformin"}}
            ],
            "edges": [
                {
                    "data": {
                        "id": "ASPIRIN--WARFARIN",
                        "source": "ASPIRIN",
                        "target": "WARFARIN",
                        "severity": "severe",
                        "explanation": "Increased bleeding risk"
                    }
                }
            ]
        }
    }

    engine = NetworkXEngine(mediko_client=mock_client)
    G = await engine.build_graph(["Aspirin", "Warfarin", "Metformin"])

    assert "ASPIRIN" in G
    assert "WARFARIN" in G
    assert "METFORMIN" in G
    assert G.has_edge("ASPIRIN", "WARFARIN")
    assert not G.has_edge("ASPIRIN", "METFORMIN")
    
    edge_data = G["ASPIRIN"]["WARFARIN"]
    assert edge_data["severity"] == "severe"
    assert edge_data["weight"] == 4.0
    assert edge_data["explanation"] == "Increased bleeding risk"

def test_calculate_risk_no_interactions():
    G = nx.Graph()
    G.add_node("ASPIRIN")
    G.add_node("METFORMIN")

    engine = NetworkXEngine()
    score, details = engine.calculate_risk(G)

    # W = 0 => 100 * e^0 = 100
    assert score == 100
    assert details["total_weight"] == 0.0
    assert details["has_contraindicated"] is False

def test_calculate_risk_exponential_decay():
    G = nx.Graph()
    G.add_node("ASPIRIN")
    G.add_node("WARFARIN")
    # Add a moderate interaction (weight = 2.0)
    G.add_edge("ASPIRIN", "WARFARIN", severity="moderate", weight=2.0)

    engine = NetworkXEngine()
    score, details = engine.calculate_risk(G)

    # W = 2.0 => 100 * e^(-0.15 * 2) = 100 * e^(-0.3) = 100 * 0.740818 = 74.08 -> 74
    expected_score = round(100.0 * math.exp(-0.15 * 2.0))
    assert score == expected_score
    assert score == 74
    assert details["total_weight"] == 2.0

def test_calculate_risk_contraindicated_cap():
    G = nx.Graph()
    G.add_node("DRUG_A")
    G.add_node("DRUG_B")
    # Add mild (weight = 1.0) and contraindicated (weight = 5.0)
    # Wait, total weight W = 1.0 (if u/v/data edge)
    # If contraindicated only, W = 5.0 => 100 * e^(-0.15 * 5) = 100 * e^(-0.75) = 100 * 0.472 = 47. 47 is already < 80, so cap does not alter it.
    # What if we have a very small weight but contraindicated? e.g. W = 0.5?
    # Let's say we have contraindicated with weight 1.0 for testing purposes
    # Or let's test a case where raw score would be 90, but cap sets it to 80.
    # e.g., if weight W = 0.5 (or we explicitly set contraindicated weight = 0.5 or 1.0 in test)
    # If W = 1.0 => 100 * e^(-0.15 * 1.0) = 86. With contraindicated, should be capped at 80!
    G.add_edge("DRUG_A", "DRUG_B", severity="contraindicated", weight=1.0)

    engine = NetworkXEngine()
    score, details = engine.calculate_risk(G)

    # Raw score = 100 * e^(-0.15 * 1) = 86
    # Contraindicated exists => capped at 80
    assert score == 80
    assert details["has_contraindicated"] is True

def test_to_cytoscape():
    G = nx.Graph()
    G.add_node("ASPIRIN", label="Aspirin")
    G.add_node("WARFARIN", label="Warfarin")
    G.add_edge("ASPIRIN", "WARFARIN", severity="severe", color="#ef4444", explanation="Increased bleeding risk")

    engine = NetworkXEngine()
    cytoscape_json = engine.to_cytoscape(G)

    assert "nodes" in cytoscape_json
    assert "edges" in cytoscape_json
    assert len(cytoscape_json["nodes"]) == 2
    assert len(cytoscape_json["edges"]) == 1

    node_ids = [n["data"]["id"] for n in cytoscape_json["nodes"]]
    assert "ASPIRIN" in node_ids
    assert "WARFARIN" in node_ids

    edge = cytoscape_json["edges"][0]["data"]
    assert edge["source"] == "ASPIRIN"
    assert edge["target"] == "WARFARIN"
    assert edge["severity"] == "severe"
    assert edge["color"] == "#ef4444"
