"""
Mediko Knowledge — Cytoscape.js Graph Transformer.

Transforms a list of ``DrugInteraction`` ORM objects into a Cytoscape.js-
compatible JSON structure (nodes + edges) for front-end visualisation.

Severity levels are mapped to a colour palette following clinical
convention:
    mild           → green  (#22c55e)
    moderate       → amber  (#eab308)
    severe         → red    (#ef4444)
    contraindicated → black (#1e1e1e)
"""

from __future__ import annotations

from typing import Any

from app.models.drug import DrugInteraction

SEVERITY_COLORS: dict[str, str] = {
    "mild": "#22c55e",
    "moderate": "#eab308",
    "severe": "#ef4444",
    "contraindicated": "#1e1e1e",
}

DEFAULT_COLOR = "#6b7280"


class GraphTransformer:
    """Stateless converter: ORM interactions → Cytoscape.js elements."""

    @staticmethod
    def to_cytoscape(
        drug_names: list[str],
        interactions: list[DrugInteraction],
    ) -> dict[str, list[dict[str, Any]]]:
        """Build a ``{nodes, edges}`` payload.

        Parameters
        ----------
        drug_names:
            The user-requested drugs — guaranteed to appear as nodes even
            when they have no interactions.
        interactions:
            ORM objects with eagerly-loaded ``.drug_a`` / ``.drug_b``.
        """
        nodes: list[dict[str, Any]] = []
        edges: list[dict[str, Any]] = []
        seen_nodes: set[str] = set()

        # Ensure every requested drug appears as a node.
        for name in drug_names:
            key = name.upper()
            if key not in seen_nodes:
                seen_nodes.add(key)
                nodes.append({"data": {"id": key, "label": name}})

        # Walk interactions — add nodes for any newly-discovered drugs and
        # create an edge for each pair.
        for ix in interactions:
            source = ix.drug_a.generic_name.upper()
            target = ix.drug_b.generic_name.upper()

            for raw, key in [
                (ix.drug_a.generic_name, source),
                (ix.drug_b.generic_name, target),
            ]:
                if key not in seen_nodes:
                    seen_nodes.add(key)
                    nodes.append({"data": {"id": key, "label": raw}})

            color = SEVERITY_COLORS.get(ix.severity, DEFAULT_COLOR)
            edges.append(
                {
                    "data": {
                        "id": f"{source}--{target}",
                        "source": source,
                        "target": target,
                        "severity": ix.severity,
                        "color": color,
                        "explanation": ix.explanation,
                    }
                }
            )

        return {"nodes": nodes, "edges": edges}
