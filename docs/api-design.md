# REST API Design Specification - Mediko Knowledge

This document details the REST API specifications for the **Mediko Knowledge** platform endpoints. All requests and responses exchange standard JSON payloads.

---

## 1. Drug Metadata Exploration

### 1.1. Search Drugs
* **Route**: `GET /api/v1/drugs/search`
* **Parameters**:
  * `q` (string, required): Search query (supports fuzzy matching).
  * `limit` (integer, optional, default=10): Maximum matches to return.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "query": "aspirn",
    "results": [
      {
        "id": "drug_uuid_1",
        "brand_name": "aspirin",
        "generic_name": "aspirin",
        "drug_class": "NSAID",
        "match_confidence": 0.88
      }
    ]
  }
  ```

### 1.2. Get Drug Profile
* **Route**: `GET /api/v1/drugs/{drug_id}`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "data": {
      "id": "drug_uuid_1",
      "brand_name": "aspirin",
      "generic_name": "aspirin",
      "drug_class": "NSAID",
      "ndc_code": "0904-2012-60",
      "rxcui": "1191",
      "compositions": [
        { "component": "aspirin", "amount": "325", "unit": "mg" }
      ]
    }
  }
  ```

### 1.3. Get Drug Side Effects
* **Route**: `GET /api/v1/drugs/{drug_id}/side-effects`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "drug_id": "drug_uuid_1",
    "side_effects": [
      { "name": "nausea", "frequency": "common" },
      { "name": "gastric bleeding", "frequency": "rare" }
    ]
  }
  ```

---

## 2. Drug Relationship Networks

### 2.1. Get Single Drug Interactions
* **Route**: `GET /api/v1/drugs/{drug_id}/interactions`
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "interactions": [
      {
        "drug_b_name": "warfarin",
        "severity": "severe",
        "explanation": "Increased bleeding risk."
      }
    ]
  }
  ```

### 2.2. Generate Interaction Network Graph
* **Route**: `POST /api/v1/interactions/graph`
* **Request Payload**:
  ```json
  {
    "drugs": ["aspirin", "warfarin", "clopidogrel"]
  }
  ```
* **Response (200 OK)**:
  * Returns Cytoscape.js formatted network details.
  ```json
  {
    "success": true,
    "data": {
      "nodes": [
        { "data": { "id": "ASPIRIN" } },
        { "data": { "id": "WARFARIN" } },
        { "data": { "id": "CLOPIDOGREL" } }
      ],
      "edges": [
        {
          "data": {
            "source": "ASPIRIN",
            "target": "WARFARIN",
            "severity": "severe",
            "color": "red",
            "explanation": "Increased bleeding risk."
          }
        }
      ]
    }
  }
  ```

---

## 3. FDA Intelligence

### 3.1. Get FDA Safety Alerts
* **Route**: `GET /api/v1/fda/alerts`
* **Parameters**:
  * `drug` (string, optional): Filter alerts by drug generic name.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "alerts": [
      {
        "drug_name": "warfarin",
        "alert_type": "Black Box Warning",
        "alert_text": "Bleeding risk: Major or fatal bleeding may occur...",
        "published_date": "2025-11-12"
      }
    ]
  }
  ```

### 3.2. Get FDA Recalls
* **Route**: `GET /api/v1/fda/recalls`
* **Parameters**:
  * `manufacturer` (string, optional): Filter recalls by manufacturer name.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "recalls": [
      {
        "recall_number": "D-1893-2025",
        "recall_class": "Class II",
        "manufacturer": "Generics Pharma Corp",
        "reason": "Subpotency: Active ingredient levels fell below spec limits.",
        "status": "Ongoing",
        "distribution_pattern": "Nationwide",
        "date_announced": "2026-01-15"
      }
    ]
  }
  ```

---

## 4. Pharmaceutical Analytics

### 4.1. Get Adverse Event Distribution
* **Route**: `GET /api/v1/analytics/adverse-events`
* **Parameters**:
  * `drug` (string, required): Generic name of the drug.
* **Response (200 OK)**:
  ```json
  {
    "success": true,
    "drug": "warfarin",
    "adverse_events_distribution": {
      "hemorrhage": 12450,
      "bruising": 4200,
      "hematuria": 2100,
      "dizziness": 890
    }
  }
  ```
