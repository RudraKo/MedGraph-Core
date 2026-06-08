from typing import List, Tuple, Optional, Dict, Any
from rapidfuzz import process, fuzz
import re

class DrugMatcher:
    """
    Fuzzy string matching for drug interactions using rapidfuzz C++ bindings
    for maximum performance over large datasets.
    """
    
    # Define the minimum confidence score (0.0 to 1.0) to consider a match valid.
    MIN_CONFIDENCE_THRESHOLD = 0.65
    
    @staticmethod
    def extract_drugs(extracted_text: str, known_drugs: List[str]) -> List[Dict[str, Any]]:
        """
        Tokenizes the extracted text and calculates the Levenshtein-based similarity
        against the known drug database for multi-drug extraction.
        
        Args:
            extracted_text (str): The sanitized OCR output.
            known_drugs (List[str]): A list of uppercase valid drug names retrieved from the database.
            
        Returns:
            List[Dict[str, Any]]: A list of extracted token objects with metadata.
        """
        if not extracted_text or not known_drugs:
            return []

        tokens = [t.strip() for t in re.split(r'\s+', extracted_text) if t.strip()]
        results = []
        
        # A simple greedy approach: test each word.
        # (For advanced extraction, sliding window n-grams are better, but this suffices for MVP)
        for token in tokens:
            if len(token) < 3:
                # Ignore very short tokens or noise
                results.append({
                    "text": token,
                    "matched_drug": None,
                    "confidence": 0.0,
                    "is_known": False
                })
                continue

            match_result = process.extractOne(
                query=token, 
                choices=known_drugs, 
                scorer=fuzz.partial_ratio
            )
            
            if match_result:
                matched_string, unnormalized_score, _ = match_result
                confidence_score = unnormalized_score / 100.0
                
                if confidence_score >= DrugMatcher.MIN_CONFIDENCE_THRESHOLD:
                    results.append({
                        "text": token,
                        "matched_drug": matched_string,
                        "confidence": confidence_score,
                        "is_known": True
                    })
                else:
                    results.append({
                        "text": token,
                        "matched_drug": None,
                        "confidence": confidence_score,
                        "is_known": False
                    })
            else:
                results.append({
                    "text": token,
                    "matched_drug": None,
                    "confidence": 0.0,
                    "is_known": False
                })
                
        return results
