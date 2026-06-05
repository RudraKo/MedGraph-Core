"""
Mediko Knowledge — Graph Transformer Unit Tests.

Pure business logic — no DB, no HTTP.  Tests the Cytoscape.js payload
builder in isolation.
"""

from __future__ import annotations

import uuid
from types import SimpleNamespace

from app.services.drug_graph import GraphTransformer, SEVERITY_COLORS


def _make_drug(name: str) -> SimpleNamespace:
    """Lightweight stand-in for a Drug ORM object."""
    return SimpleNamespace(id=uuid.uuid4(), generic_name=name)


def _make_interaction(
    drug_a: SimpleNamespace,
    drug_b: SimpleNamespace,
    severity: str = "moderate",
) -> SimpleNamespace:
    """Lightweight stand-in for a DrugInteraction ORM object."""
    return SimpleNamespace(
        drug_a=drug_a,
        drug_b=drug_b,
        severity=severity,
        explanation=f"{drug_a.generic_name} + {drug_b.generic_name} interaction.",
    )


class TestGraphTransformer:
    """Unit tests for GraphTransformer.to_cytoscape()."""

    def test_empty_interactions(self):
        """All requested drugs appear as nodes even without edges."""
        graph = GraphTransformer.to_cytoscape(["Aspirin", "Ibuprofen"], [])
        assert len(graph["nodes"]) == 2
        assert len(graph["edges"]) == 0

        node_ids = {n["data"]["id"] for n in graph["nodes"]}
        assert "ASPIRIN" in node_ids
        assert "IBUPROFEN" in node_ids

    def test_single_interaction(self):
        """One interaction → two nodes + one edge with correct colour."""
        asp = _make_drug("Aspirin")
        ibu = _make_drug("Ibuprofen")
        ix = _make_interaction(asp, ibu, "severe")

        graph = GraphTransformer.to_cytoscape(
            ["Aspirin", "Ibuprofen"], [ix]
        )

        assert len(graph["nodes"]) == 2
        assert len(graph["edges"]) == 1

        edge = graph["edges"][0]["data"]
        assert edge["severity"] == "severe"
        assert edge["color"] == SEVERITY_COLORS["severe"]

    def test_deduplicates_nodes(self):
        """Drugs mentioned both in the request list and in interactions
        should only appear once as nodes."""
        asp = _make_drug("Aspirin")
        ibu = _make_drug("Ibuprofen")
        ix = _make_interaction(asp, ibu)

        graph = GraphTransformer.to_cytoscape(
            ["Aspirin", "Ibuprofen"], [ix]
        )
        assert len(graph["nodes"]) == 2  # not 4

    def test_discovers_unrequested_drugs(self):
        """If an interaction references a drug not in the request list,
        it should still be added as a node."""
        asp = _make_drug("Aspirin")
        war = _make_drug("Warfarin")
        ix = _make_interaction(asp, war, "contraindicated")

        graph = GraphTransformer.to_cytoscape(["Aspirin"], [ix])

        node_ids = {n["data"]["id"] for n in graph["nodes"]}
        assert "WARFARIN" in node_ids
        assert len(graph["nodes"]) == 2

    def test_multiple_interactions(self):
        """Multiple interactions produce multiple edges."""
        a = _make_drug("DrugA")
        b = _make_drug("DrugB")
        c = _make_drug("DrugC")

        interactions = [
            _make_interaction(a, b, "mild"),
            _make_interaction(b, c, "severe"),
            _make_interaction(a, c, "moderate"),
        ]

        graph = GraphTransformer.to_cytoscape(
            ["DrugA", "DrugB", "DrugC"], interactions
        )

        assert len(graph["nodes"]) == 3
        assert len(graph["edges"]) == 3
