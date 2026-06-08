from abc import ABC, abstractmethod
import math
from typing import Dict, Any, List
from pydantic import BaseModel
from app.services.interactions.models import SeverityLevel

class ScoringResult(BaseModel):
    raw_weight: int
    normalized_score: int
    clinical_band: str
    severity_counts: Dict[str, int]
    dominant_severity_driver: str
    explanation: str

class RiskScoringStrategy(ABC):
    @abstractmethod
    def calculate(self, raw_weight: int, severity_counts: Dict[str, int]) -> ScoringResult:
        pass

class TransparentRiskStrategy(RiskScoringStrategy):
    """
    Transparent, explainable clinical scoring strategy.
    
    No black-box math. Uses a straightforward weighted sum:
    MILD = 1
    MODERATE = 2
    SEVERE = 4
    CONTRAINDICATED = 100
    
    The score is capped at 100.
    """
    def calculate(self, raw_weight: int, severity_counts: Dict[str, int]) -> ScoringResult:
        has_contraindicated = severity_counts.get(SeverityLevel.CONTRAINDICATED.value, 0) > 0
        
        # 1. Sum up transparent score
        transparent_score = (
            severity_counts.get(SeverityLevel.MILD.value, 0) * 1 +
            severity_counts.get(SeverityLevel.MODERATE.value, 0) * 2 +
            severity_counts.get(SeverityLevel.SEVERE.value, 0) * 4 +
            severity_counts.get(SeverityLevel.CONTRAINDICATED.value, 0) * 100
        )
        
        normalized = min(100, transparent_score)
        
        # 2. Determine Clinical Band
        if normalized == 0:
            band = "Safe"
        elif normalized <= 2:
            band = "Low"
        elif normalized <= 5:
            band = "Moderate"
        elif normalized < 100:
            band = "High"
        else:
            band = "Critical"
            
        # 3. Find Dominant Severity Driver
        dominant = "none"
        for level in [SeverityLevel.CONTRAINDICATED, SeverityLevel.SEVERE, SeverityLevel.MODERATE, SeverityLevel.MILD]:
            if severity_counts.get(level.value, 0) > 0:
                dominant = level.value
                break
                
        # 4. Build Transparent Explanation
        if normalized == 0:
            explanation = "No known pharmacological interactions detected between the prescribed medications."
        else:
            active_severities = [f"{count} {level}" for level, count in severity_counts.items() if count > 0]
            explanation = f"Detected {', '.join(active_severities)} interactions. Cumulative clinical score: {normalized}/100."
            if has_contraindicated:
                explanation += " WARNING: Contraindicated combination detected. Do not prescribe."

        return ScoringResult(
            raw_weight=transparent_score,
            normalized_score=normalized,
            clinical_band=band,
            severity_counts=severity_counts,
            dominant_severity_driver=dominant,
            explanation=explanation
        )
