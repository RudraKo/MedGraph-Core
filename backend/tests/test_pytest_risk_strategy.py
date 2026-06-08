import pytest
from app.services.interactions.interaction_engine import InteractionEngine, InteractionRecord, SeverityLevel
from app.services.interactions.scoring_strategies import TransparentRiskStrategy

def test_transparent_strategy_mild_only():
    """
    Verifies that mild interactions result in a low risk classification
    under the TransparentRiskStrategy.
    """
    engine = InteractionEngine(scoring_strategy=TransparentRiskStrategy())
    
    drugs = ["DRUG_0", "DRUG_1"]
    mock_db = [
        InteractionRecord(
            drug_a="DRUG_0",
            drug_b="DRUG_1",
            severity=SeverityLevel.MILD,
            explanation="Mild interaction"
        )
    ]
    
    result = engine.analyze_prescription(drugs, mock_db)
    
    assert result["raw_weight"] == 1
    assert result["risk_score"] == 1
    assert result["clinical_band"] == "Low"
    assert result["dominant_severity_driver"] == SeverityLevel.MILD.value

def test_transparent_strategy_contraindicated_cap():
    """
    Ensures that any contraindicated interaction forces a maximum score of 100
    under the TransparentRiskStrategy.
    """
    engine = InteractionEngine(scoring_strategy=TransparentRiskStrategy())
    
    # One contraindicated interaction
    records = [
        InteractionRecord(drug_a="A", drug_b="B", severity=SeverityLevel.CONTRAINDICATED, explanation="Fatal")
    ]
    
    result = engine.analyze_prescription(["A", "B"], records)
    
    assert result["raw_weight"] == 100
    assert result["risk_score"] == 100
    assert result["clinical_band"] == "Critical"
    assert "Contraindicated combination" in result["explanation"]

def test_engine_integration_with_transparent_strategy():
    engine = InteractionEngine(scoring_strategy=TransparentRiskStrategy())
    records = [
        InteractionRecord(drug_a="A", drug_b="B", severity=SeverityLevel.SEVERE, explanation="X"),
        InteractionRecord(drug_a="B", drug_b="C", severity=SeverityLevel.MODERATE, explanation="Y")
    ]
    
    result = engine.analyze_prescription(["A", "B", "C"], records)
    
    assert "raw_weight" in result
    assert "severity_counts" in result
    assert "dominant_severity_driver" in result
    assert "explanation" in result
    assert result["dominant_severity_driver"] == "severe"
    assert result["severity_counts"]["severe"] == 1
    assert result["severity_counts"]["moderate"] == 1
