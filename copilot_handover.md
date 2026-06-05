# MedGraph AI — VS Code Copilot Deep Context & Handover

This file contains the comprehensive state of the **MedGraph Core** clinical decision support platform, including full database schemas, API contracts, image processing parameters, risk scoring equations, frontend mappings, test structures, and next development steps.

---

## 1. Architectural Boundaries: MedGraph Core vs. Mediko Knowledge

MedGraph-AI is split into two systems. When editing files, keep this boundary in mind:

```
+-------------------------------------------------------------------------------+
|                             MEDGRAPH-AI WORKSPACE                             |
|                                                                               |
|  +-------------------------------+         +-------------------------------+  |
|  |       MEDIKO KNOWLEDGE        |         |         MEDGRAPH CORE         |  |
|  |   (Stateless Drug Master)     |         |    (Stateful Operational)     |  |
|  |                               |         |                               |  |
|  |  - Relational: PostgreSQL     |         |  - Relational: SQLite         |  |
|  |  - NoSQL: MongoDB (Profiles)  |         |    (medgraph.db)              |  |
|  |  - Runs: Port 8000            |         |  - Runs: Port 8000            |  |
|  +---------------+---------------+         +---------------+---------------+  |
|                  ^                                         |                  |
|                  |          HTTP queries via httpx         |                  |
|                  +-----------------------------------------+                  |
+-------------------------------------------------------------------------------+
```

---

## 2. Comprehensive Database Schemas (SQLite)

The operational database for users, prescriptions, schedules, and adherence is SQLite (`medgraph.db`), defined in `backend/app/infrastructure/db/database.py` and mapped using SQLAlchemy models in `backend/app/domain/models/`.

### 2.1 User Model (`backend/app/domain/models/user.py`)
- **Table Name**: `users`
- **Fields**:
  - `id` (`String`, Primary Key, default: `uuid4`)
  - `email` (`String`, Unique, Indexed, Nullable=False)
  - `hashed_password` (`String`, Nullable=False)
  - `phone` (`String`, Nullable=True)
  - `role` (`Enum(UserRole)`, default: `UserRole.PATIENT`, values: `"patient"`, `"caretaker"`, `"doctor"`)
  - `is_active` (`Boolean`, default: `True`)

### 2.2 Prescription Model (`backend/app/domain/models/prescription.py`)
- **Table Name**: `prescriptions`
- **Fields**:
  - `id` (`String`, Primary Key, default: `uuid4`)
  - `patient_id` (`String`, Indexed, Nullable=False)
  - `upload_date` (`DateTime`, default: `UTC NOW`)
  - `image_url` (`String`, Nullable=True) — *Currently stores image filename as a mock.*
  - `analysis_status` (`Enum(AnalysisStatus)`, default: `PENDING`, values: `"PENDING"`, `"PROCESSED"`, `"FAILED"`)
  - `extracted_text` (`String`, Nullable=True) — *Raw text output from Tesseract.*
  - `matched_drugs` (`JSON`, default: `[]`) — *JSON list of strings containing resolved canonical drug names.*
- **Relationships**:
  - `schedules`: `relationship("MedicationSchedule", back_populates="prescription", cascade="all, delete-orphan")`

### 2.3 Medication Schedule Model (`backend/app/domain/models/prescription.py`)
- **Table Name**: `medication_schedules`
- **Fields**:
  - `id` (`String`, Primary Key, default: `uuid4`)
  - `prescription_id` (`String`, ForeignKey(`prescriptions.id`), Nullable=False)
  - `patient_id` (`String`, Indexed, Nullable=False)
  - `drug_name` (`String`, Nullable=False)
  - `dosage` (`String`, Nullable=True)
  - `scheduled_time` (`Time`, Nullable=False)

---

## 3. Detailed API Contracts

All MedGraph Core API endpoints are registered in `backend/main.py` under the `/api/v1` prefix.

### 3.1 Authentication endpoints (`backend/app/api/v1/auth.py`)
- **`POST /api/v1/auth/register`**:
  - **Payload**: `{"email": "...", "password": "...", "role": "patient", "phone": "..."}`
  - **Response**: `{"access_token": "JWT_TOKEN", "token_type": "bearer", "role": "patient", "is_new": true}`
- **`POST /api/v1/auth/login`**:
  - **Payload**: `{"email": "...", "password": "..."}`
  - **Response**: `{"access_token": "JWT_TOKEN", "token_type": "bearer", "role": "patient", "is_new": true}`

### 3.2 Prescription Upload & Retrieval (`backend/app/api/v1/prescriptions.py`)
- **`POST /api/v1/prescriptions/upload`**:
  - **Headers**: `Authorization: Bearer <JWT_TOKEN>`
  - **Form Data**: `image` (Multipart File upload: PNG, JPEG, WEBP; max 5MB).
  - **Process**: Commits a `PENDING` prescription record, then initiates background thread OCR.
  - **Response** (HTTP 202 Accepted):
    ```json
    {
      "success": true,
      "message": "Prescription uploaded successfully. OCR analysis is running in the background.",
      "prescription_id": "UUID-STRING",
      "status": "PENDING"
    }
    ```
- **`GET /api/v1/prescriptions/{prescription_id}`**:
  - **Headers**: `Authorization: Bearer <JWT_TOKEN>`
  - **Process**: Fetches details. If `PROCESSED`, invokes `NetworkXEngine` to build interaction graphs, calculate decay risk, and generate Cytoscape nodes and edges dynamically.
  - **Response** (HTTP 200 OK):
    ```json
    {
      "id": "UUID-STRING",
      "patient_id": "USER-UUID",
      "upload_date": "2026-06-05T12:00:00Z",
      "status": "PROCESSED",
      "matched_drugs": ["AMOXICILLIN"],
      "extracted_text": "AMOXICILLIN 500MG",
      "risk_score": 100,
      "risk_details": {
        "total_weight": 0.0,
        "has_contraindicated": false,
        "severity_counts": {
          "mild": 0, "moderate": 0, "severe": 0, "contraindicated": 0
        },
        "raw_score": 100.0
      },
      "cytoscape_graph": {
        "nodes": [
          { "data": { "id": "AMOXICILLIN", "label": "AMOXICILLIN" } }
        ],
        "edges": []
      }
    }
    ```
- **`GET /api/v1/prescriptions/`**:
  - **Headers**: `Authorization: Bearer <JWT_TOKEN>`
  - **Response**: `{"prescriptions": [{"id": "...", "upload_date": "...", "status": "...", "matched_drugs": [...]}]}`

---

## 4. Deep-Dive: Image Preprocessing Pipeline (OpenCV)

The preprocessing logic resides in `backend/app/services/ocr/image_processor.py`. The steps execute in this sequence:

1. **Decoding**: Converts binary stream to image using `cv2.imdecode` in `IMREAD_COLOR` mode.
2. **Resizing**: Multiplies size by `fx=2.0, fy=2.0` via `cv2.INTER_CUBIC` interpolation to improve resolution for small print on medicine boxes.
3. **Grayscale**: Converts to single-channel 8-bit using `cv2.COLOR_BGR2GRAY`.
4. **Contrast Enhancement (CLAHE)**: Locally equalizes pixel histograms to resolve light hotspots/camera flashes on glossy packaging.
   - `clipLimit = 2.0`
   - `tileGridSize = (8, 8)`
5. **Blurring**: Smooths edges using `cv2.GaussianBlur` with a `(5, 5)` kernel.
6. **Adaptive Binarization**:
   - Method: `cv2.ADAPTIVE_THRESH_GAUSSIAN_C`
   - Threshold Type: `cv2.THRESH_BINARY_INV` (inverts text to white pixels on a black background)
   - Block Size: `11`
   - Constant (C): `2`
7. **Noise Removal**: Applies morphological closing (`cv2.MORPH_CLOSE`) using a standard rectangular `(2, 2)` kernel.
8. **Auto-Rotation (Skew Correction)**:
   - Dilates working copy using rectangular kernel `(15, 3)` to connect adjacent letters into unified text blocks.
   - Finds contours using `cv2.RETR_EXTERNAL` and `cv2.CHAIN_APPROX_SIMPLE`.
   - Selects the largest contour and computes the minimum bounding box using `cv2.minAreaRect`.
   - Corrects angles: maps bounding-box angles to standard offset angles. Ignores minor skews ($|angle| < 1.0^{\circ}$).
   - Applies `cv2.getRotationMatrix2D` and `cv2.warpAffine` using cubic interpolation (`cv2.INTER_CUBIC`) and border replication (`cv2.BORDER_REPLICATE`).
9. **Text Region Cropping**:
   - Identifies text lines by filtering contours with an aspect ratio $> 1.5$ (Width/Height).
   - Crops to bounding box of the best text area, adding a 5% padding margin on all sides.
10. **Inversion**: Runs `cv2.bitwise_not` to invert pixels back to black characters on a clean white background, matching Tesseract's optimal format.

---

## 5. Drug Name Resolution Mechanics

Implemented in `backend/app/services/graph/resolver.py`:

- **Outbound Search**: Queries Mediko Knowledge’s `/api/v1/drugs/search?q={token}` API using `httpx.AsyncClient`.
- **Mapping Index**: Flattens search results into a choice array matching both `generic_name` and `brand_name` keys in uppercase.
- **Fuzzy Scorer**: Employs `rapidfuzz.process.extractOne` with `rapidfuzz.fuzz.partial_ratio`.
- **Threshold**: Requires a normalized score of $\ge 0.65$ to consider the match successful. Returns matched drug object with ID and standard name.

---

## 6. Risk Scoring Engine Math (NetworkX)

Calculated in `backend/app/services/graph/networkx_engine.py`:

- **Regimen Network**: Modeled as an undirected Graph `G = nx.Graph()`.
- **Regimen Weight ($W$)**: Sum of edge weights for detected interactions.
- **Edge Clinical Weights**:
  - `"mild"`: 1.0
  - `"moderate"`: 2.0
  - `"severe"`: 4.0
  - `"contraindicated"`: 5.0
- **Exponential Safety Scoring Function**:
  $$Score = 100 \times e^{-0.15 \times W}$$
- **Safety Ceiling (Cap)**: If any edge contains the severity `"contraindicated"`, the calculated score is capped:
  $$Score = \min(Score, 80)$$
- **Score Range**: Capped at `100` (perfect safety, $W=0.0$) and floored at `0`. Rounded to the nearest integer.

---

## 7. Frontend Visualization & Sandbox Interface

### 7.1 Cytoscape Canvas (`frontend/src/components/ui/CytoscapeCanvas.tsx`)
- Instantiates a `cytoscape` canvas inside a React `useRef` container.
- Uses the `cose` force-directed layout.
- **Node Styles**:
  - Circular nodes, diameter `65px`.
  - Color: Sky-500 (`#0ea5e9`), border: Sky-600 (`#0284c7`).
  - Text: Centered, white, bold.
- **Edge Styles**:
  - Color: Maps to the edge's `color` attribute.
  - Severity Colors: `mild` $\rightarrow$ Green (`#22c55e`), `moderate` $\rightarrow$ Amber (`#eab308`), `severe` $\rightarrow$ Red (`#ef4444`), `contraindicated` $\rightarrow$ Black (`#1e1e1e`).
  - Labels display severity text.
- **Events**: Handles `tap` on edges and triggers `onEdgeClick` callback containing explanation, severity, and node names.

### 7.2 Prescription Page (`frontend/src/pages/PrescriptionUploadPage.tsx`)
- **Tenant Switcher**: Allows selecting Patient A, Patient B, or Doctor. Switches JWT and updates local state.
- **Upload Box**: Simple file uploader. Uploads form-data asynchronously using browser fetch and local JWT token.
- **State Polling**: Automatically triggers polling every 2 seconds if the selected prescription status is `PENDING`.
- **Visual indicators**:
  - Circular gauge for Safety Score index.
  - Interactive Cytoscape canvas container.
  - Bottom edge inspection box showing clinical advice on link selection.

---

## 8. Verification & Tests Status

We have **73 automated backend tests passing** successfully, covering all components.

### Core Test Files:
- [test_prescription_upload.py](file:///Users/punarvashu/Desktop/MedGraph-AI/backend/tests/test_prescription_upload.py) (Phase 1): Tests upload routes, content restrictions, sizes, and multi-tenant security blocks.
- [test_image_processor.py](file:///Users/punarvashu/Desktop/MedGraph-AI/backend/tests/test_image_processor.py) (Phase 2): Tests OpenCV image formatting.
- [test_drug_resolver.py](file:///Users/punarvashu/Desktop/MedGraph-AI/backend/tests/test_drug_resolver.py) (Phase 3): Tests async HTTP mocks for Mediko search and RapidFuzz scoring.
- [test_networkx_engine.py](file:///Users/punarvashu/Desktop/MedGraph-AI/backend/tests/test_networkx_engine.py) (Phase 4 & 5): Tests graph models, exponential decay equations, and contraindicated ceilings.

To run tests:
```bash
cd backend
pytest
```

---

## 9. Context & Guide for VS Code Copilot

> [!IMPORTANT]
> **OPERATIONAL RULE**: Do NOT generate any future implementation plans, schedule recommendations, file storage mechanisms, or other code additions by yourself. The user will explicitly provide the future plans, requirements, and instructions when needed. Limit all suggestions and completions strictly to the files and scope requested by the user.
