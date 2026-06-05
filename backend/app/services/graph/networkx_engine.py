import networkx as nx
import math
from typing import List, Dict, Any, Optional, Tuple
import structlog

from app.services.mediko_client import MedikoClient

logger = structlog.get_logger(__name__)

SEVERITY_WEIGHTS = {
    "mild": 1.0,
    "moderate": 2.0,
    "severe": 4.0,
    "contraindicated": 5.0
}

SEVERITY_COLORS = {
    "mild": "#22c55e",
    "moderate": "#eab308",
    "severe": "#ef4444",
    "contraindicated": "#1e1e1e",
}

class NetworkXEngine:
    def __init__(self, mediko_client: Optional[MedikoClient] = None):
        self.client = mediko_client or MedikoClient()

    async def build_graph(self, drugs: List[str]) -> nx.Graph:
        """
        Queries Mediko Knowledge for interaction details and populates a NetworkX Graph.
        """
        G = nx.Graph()
        
        # 1. Standardize and add all drug nodes
        normalized_drugs = [d.strip().upper() for d in drugs if d.strip()]
        for drug in normalized_drugs:
            G.add_node(drug, label=drug)

        if len(normalized_drugs) < 2:
            return G

        # 2. Get interaction graph from Mediko
        res = await self.client.get_interaction_graph(normalized_drugs)
        # Check success and get data elements
        if not res or not res.get("success"):
            logger.warning("networkx_engine_mediko_failed_or_empty", response=res)
            return G

        data = res.get("data", {})
        edges_data = data.get("edges") or []

        # 3. Add edges representing drug-drug interactions
        for edge in edges_data:
            edge_data = edge.get("data", {})
            source = edge_data.get("source", "").upper()
            target = edge_data.get("target", "").upper()
            severity = edge_data.get("severity", "mild").lower()
            explanation = edge_data.get("explanation", "")
            color = SEVERITY_COLORS.get(severity, "#6b7280")

            if source in G and target in G:
                G.add_edge(
                    source,
                    target,
                    severity=severity,
                    weight=SEVERITY_WEIGHTS.get(severity, 1.0),
                    explanation=explanation,
                    color=color
                )

        return G

    def calculate_risk(self, G: nx.Graph) -> Tuple[int, Dict[str, Any]]:
        """
        Calculates the exponential decay hazard score:
        Score = 100 * e^(-0.15 * W)
        If any contraindicated interaction exists, the maximum score is capped at 80.
        
        Returns:
            Tuple of (rounded_score, risk_details)
        """
        total_weight = 0.0
        has_contraindicated = False
        severity_counts = {"mild": 0, "moderate": 0, "severe": 0, "contraindicated": 0}

        for u, v, data in G.edges(data=True):
            severity = data.get("severity", "mild").lower()
            weight = data.get("weight", 1.0)
            total_weight += weight
            
            if severity == "contraindicated":
                has_contraindicated = True
            
            if severity in severity_counts:
                severity_counts[severity] += 1

        # Calculate hazard score
        raw_score = 100.0 * math.exp(-0.15 * total_weight)
        rounded_score = round(raw_score)

        # Apply Contraindicated Cap (Max score of 80 if a contraindicated combination exists)
        if has_contraindicated and rounded_score > 80:
            rounded_score = 80

        # Bound score between 0 and 100
        rounded_score = max(0, min(100, rounded_score))

        details = {
            "total_weight": total_weight,
            "has_contraindicated": has_contraindicated,
            "severity_counts": severity_counts,
            "raw_score": raw_score
        }
        return rounded_score, details

    @staticmethod
    def to_cytoscape(G: nx.Graph) -> Dict[str, Any]:
        """
        Translates the NetworkX Graph into a Cytoscape JSON compatible dict.
        """
        nodes = []
        edges = []
        for node, data in G.nodes(data=True):
            nodes.append({
                "data": {
                    "id": node,
                    "label": data.get("label", node)
                }
            })
        for u, v, data in G.edges(data=True):
            edges.append({
                "data": {
                    "id": f"{u}--{v}",
                    "source": u,
                    "target": v,
                    "severity": data.get("severity", "mild"),
                    "color": data.get("color", "#6b7280"),
                    "explanation": data.get("explanation", "")
                }
            })
        return {"nodes": nodes, "edges": edges}
