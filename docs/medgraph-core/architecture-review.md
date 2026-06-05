# MedGraph Core — Production Architecture Review

This document provides a production-grade architecture design for **MedGraph Core**, a Clinical Decision Support System (CDSS) for prescription scanning, conflict scoring, and intake scheduling.

---

## 1. Directory & Folder Structure

```
medgraph-core/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py
│   ├── app/
│   │   ├── api/                  # FastAPI Routers
│   │   │   ├── auth.py
│   │   │   ├── prescriptions.py
│   │   │   ├── scheduling.py
│   │   │   └── health.py
│   │   ├── core/                 # Configs, middlewares, and logging
│   │   │   ├── config.py
│   │   │   ├── security.py
│   │   │   ├── middleware.py
│   │   │   └── logging.py
│   │   ├── db/                   # SQLite session and base model
│   │   │   ├── session.py
│   │   │   └── base.py
│   │   ├── models/               # SQLAlchemy ORM schemas
│   │   │   ├── user.py
│   │   │   ├── prescription.py
│   │   │   ├── schedule.py
│   │   │   └── alert.py
│   │   ├── schemas/              # Pydantic DTOs
│   │   │   ├── auth.py
│   │   │   ├── prescription.py
│   │   │   └── schedule.py
│   │   ├── services/             # Core business engines
│   │   │   ├── ocr/
│   │   │   │   ├── image_processor.py # OpenCV skew/CLAHE/Otsu filters
│   │   │   │   └── ocr_engine.py      # Tesseract extraction
│   │   │   ├── graph/
│   │   │   │   ├── resolver.py        # RapidFuzz match client (calls Mediko search API)
│   │   │   │   └── networkx_engine.py # NetworkX graph modeling
│   │   │   ├── scheduler/
│   │   │   │   └── csp_solver.py      # CSP scheduling solver
│   │   │   └── mediko_client.py       # Async HTTP proxy to Mediko Knowledge API
│   │   └── tests/
│   │       ├── conftest.py
│   │       ├── test_ocr.py
│   │       ├── test_networkx_engine.py
│   │       └── test_csp_solver.py
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── tailwind.config.js
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── api/
        │   └── client.ts
        ├── components/
        │   ├── layout/
        │   └── ui/
        │       ├── CytoscapeCanvas.tsx # Visualizes NetworkX schemas
        │       └── UploadZone.tsx
        ├── hooks/
        │   ├── usePrescription.ts
        │   └── useSchedule.ts
        ├── pages/
        │   ├── DashboardPage.tsx
        │   ├── PrescriptionUploadPage.tsx
        │   └── SchedulePage.tsx
        └── types/
            └── index.ts
```

---

## 2. Service Boundaries

MedGraph Core is structured as modular services, communicating asynchronously and through REST API boundaries:

1. **Ingestion & Storage Service**: Receives image payloads (`Multipart/form-data`), writes metadata to SQLite, and pushes raw files to storage/disk.
2. **Image Preprocessing & OCR Pipeline**: Processes physical documents using OpenCV and triggers Tesseract OCR character extraction.
3. **Fuzzy Name Resolver**: Tokenizes extracted lines and queries Mediko Knowledge search API. Uses `RapidFuzz` to resolve tokens to validated master drug IDs.
4. **Graph & Interaction Service**: Models regimen drugs as a `NetworkX` graph structure, resolving conflicts via Mediko Knowledge interaction graph calls.
5. **Constraint Satisfaction Solver (CSP)**: Calculates drug separation schedules to stagger intakes and minimize drug interaction risks.
6. **Adherence & Alerting Engine**: Logs daily patient intake compliance and pushes consecutive-miss notifications.

---

## 3. OCR & Image Preprocessing Pipeline

```
[ Raw Upload Image ]
        │
        ▼
[ Grayscale Convert ]  ──( Standardises input channels )
        │
        ▼
[ Bilateral Filtering ] ──( Eliminates high-frequency noise while preserving text edges )
        │
        ▼
[ CLAHE Contrast ]     ──( Localised contrast stretching for poor scanner illumination )
        │
        ▼
[ Otsu Binarization ]  ──( Computes threshold value to separate background shadows )
        │
        ▼
[ Deskewing Correction ] ──( Rotates skewed text lines using Hough Line Transforms )
        │
        ▼
[ Tesseract OCR Engine ] ──( Character recognition using page segmentation mode PSM 6/11 )
        │
        ▼
[ Cleaned Text Token List ]
```

---

## 4. Interaction Resolution Pipeline

```
[ Extracted Text Tokens ]
          │
          ▼
[ Clean & Strip Patterns ]  ──( Strips numbers, units e.g. '500mg', '1x daily' )
          │
          ▼
[ Mediko Fuzzy Matching ]  ──( Batch queries: GET /api/v1/drugs/search?q={token} )
          │
          ▼
[ RapidFuzz Filtering ]    ──( Refines matches with local Jaro-Winkler ratio > 0.85 )
          │
          ▼
[ Validated Drug ID List ]
          │
          ▼
[ Mediko Graph Retrieval ] ──( Queries: POST /api/v1/interactions/graph )
          │
          ▼
[ NetworkX Construction ]  ──( Feeds nodes and edge conflict maps into NetworkX )
```

---

## 5. Risk Engine Architecture (NetworkX-Backed)

The clinical risk calculator runs inside `NetworkX` to model regimens as subgraphs, analyze transitive hazards, and compile risk scores.

### Math Mechanics
- **Interaction Severity Weights**:
  - `Contraindicated` = $5.0$
  - `Severe` = $3.0$
  - `Moderate` = $1.0$
  - `Mild` / `None` = $0.0$
- **Regimen Weight Calculation**: Sums all conflict edges in the NetworkX graph $G$:
  $$W = \sum_{e \in E(G)} \text{weight}(e)$$
- **Score Calculation (Exponential Decay)**:
  $$\text{Score} = 100 \times e^{-k \times W} \quad (\text{where } k = 0.15)$$
- **Ceiling Restriction**: If any edge $e$ in graph $G$ has a weight of $5.0$ (`Contraindicated`), the maximum possible score is capped at **80**, regardless of overall decay calculation.

---

## 6. Graph Visualization Architecture

- **Backend**: Compiles the NetworkX graph and converts it to a standard Cytoscape-compliant JSON envelope:
  ```json
  {
    "nodes": [
      { "data": { "id": "uuid_a", "label": "Aspirin", "type": "requested" } }
    ],
    "edges": [
      { "data": { "id": "edge_1", "source": "uuid_a", "target": "uuid_b", "severity": "severe", "color": "#ef4444" } }
    ]
  }
  ```
- **Frontend**: Serves the Cytoscape JSON payload to `react-cytoscapejs`, applying interactive layouts (e.g. `cose`, `cola`) and binding color-coded borders and lines to edge properties.

---

## 7. API Contracts

### A. Upload & Process Prescription
`POST /api/v1/prescriptions/upload`
- **Request (Multipart Form)**:
  - `file`: Image binary (JPG/PNG)
- **Response (JSON)**:
  ```json
  {
    "success": true,
    "prescription_id": "uuid-str",
    "extracted_text": ["Aspirin 500mg", "Ibuprofen"],
    "resolved_drugs": [
      { "id": "uuid-1", "brand_name": "Aspirin", "generic_name": "Acetylsalicylic Acid" },
      { "id": "uuid-2", "brand_name": "Ibuprofen", "generic_name": "Ibuprofen" }
    ],
    "risk_score": 85.5,
    "has_contraindications": false
  }
  ```

### B. Generate Staggered Schedule
`POST /api/v1/schedules/generate`
- **Request (JSON)**:
  ```json
  {
    "resolved_drug_ids": ["uuid-1", "uuid-2"],
    "preferred_wakeup_time": "08:00",
    "preferred_sleep_time": "22:00"
  }
  ```
- **Response (JSON)**:
  ```json
  {
    "success": true,
    "schedule_id": "uuid-s",
    "timeline": [
      { "time": "08:00", "drug_id": "uuid-1", "brand_name": "Aspirin", "instructions": "Take with water" },
      { "time": "12:00", "drug_id": "uuid-2", "brand_name": "Ibuprofen", "instructions": "Take after food (Staggered 4h from Aspirin)" }
    ]
  }
  ```

### C. Log Adherence Event
`POST /api/v1/schedules/adherence/log`
- **Request (JSON)**:
  ```json
  {
    "schedule_id": "uuid-s",
    "drug_id": "uuid-1",
    "scheduled_time": "08:00",
    "logged_time": "08:12",
    "status": "taken" 
  }
  ```
- **Response (JSON)**:
  ```json
  {
    "success": true,
    "logged_id": "uuid-l",
    "streak_count": 5
  }
  ```

---

## 8. Deployment Architecture

```
                       [ HTTPS Traffic ]
                               │
                               ▼
                    [ NGINX Proxy / LB ]
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
   [ React Static CDN ]                [ FastAPI App Containers ]
   - HTML, JS, CSS                     - Python 3.12 + OpenCV
   - Cytoscape.js UI                   - Tesseract OCR CLI Binaries
                                                  │
                                   ┌──────────────┴──────────────┐
                                   ▼                             ▼
                            [ SQLite DB ]                 [ Redis Cache ]
                            (medgraph.db)                 (Rate Limits)
                            - Volumed Disk                - Container
```

- **Tesseract Host**: The Tesseract OCR CLI binaries (`tesseract-ocr`, `tesseract-ocr-eng`) must be installed in the FastAPI runtime Docker image using a Debian package command (`apt-get install -y tesseract-ocr`).
- **Data Persistence**: SQLite `medgraph.db` file is saved inside a Docker volume mount (`/app/data`) for persistence.
- **External Integration**: Outbound HTTPS requests to the **Mediko Knowledge API** service are routed through private networks or authenticated public proxies.
