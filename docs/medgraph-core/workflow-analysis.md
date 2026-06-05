# MedGraph Core — Workflow Analysis

This document traces the step-by-step processing of a prescription through the MedGraph Core CDSS pipeline.

---

## 1. Sequence of the Core Flow

```
[ Upload Image ]
       │
       ▼
[ OCR Extraction ] ──( OpenCV Preprocessing: Skew, Contrast, Binarization )
       │           ──( Tesseract Character Recognition )
       ▼
[ Drug Resolution ] ──( Tokenizes lines )
       │            ──( Calls Mediko Search API to match brand/generic )
       ▼
[ Interaction Det. ] ──( Calls Mediko Interaction Graph API for conflicts )
       │
       ▼
[ Risk Scoring ] ──( Computes decay score based on interaction weights )
       │
       ▼
[ Graph Vis. ] ──( Forms Cytoscape nodes and edge severities )
       │
       ▼
[ Schedule Rec. ] ──( Greedy Constraint Solver staggers drug timings )
```

---

## 2. Step Details & Mechanics

### Step 1: Upload Prescription
- **Input**: Image file (JPG/PNG).
- **Process**: File uploaded to endpoint `POST /api/v1/prescriptions/upload`.

### Step 2: OCR Extraction
- **Input**: Image payload.
- **Process**:
  1. Contrast Enhancement (CLAHE) to handle poor lighting.
  2. Otsu adaptive binarization to clean shadows.
  3. Skew-detection and angle correction.
  4. Tesseract OCR processing to extract text lines.

### Step 3: Drug Name Resolution
- **Input**: Raw text lines.
- **Process**:
  1. Tokenizes text lines.
  2. Queries Mediko's fuzzy match search: `GET /api/v1/drugs/search?q={token}`.
  3. Uses RapidFuzz to compute similarity and resolve to the closest matching master drug ID.

### Step 4: Interaction Detection
- **Input**: Resolved Drug IDs.
- **Process**:
  1. Queries Mediko's interaction graph: `POST /api/v1/interactions/graph`.
  2. Receives a list of conflicts (drug A, drug B, severity, description).

### Step 5: Risk Scoring
- **Input**: Interaction severity list.
- **Process**:
  1. Maps severity weights: `Contraindicated = 5.0`, `Severe = 3.0`, `Moderate = 1.0`.
  2. Calculates total weight $W$.
  3. Runs decay function: $Score = 100 \times e^{-0.1 \times W}$.
  4. If a contraindication exists, caps the maximum score at 80.

### Step 6: Graph Visualization
- **Input**: Interaction graph elements from Mediko.
- **Process**: Maps nodes and edge colors (Green/Yellow/Red/Rose) dynamically to render a Cytoscape.js canvas.

### Step 7: Schedule Recommendation
- **Input**: Regimen list and detected overlaps.
- **Process**:
  1. Defines constraints (e.g., Calcium and Levothyroxine must be separated by 4 hours).
  2. Greedy Constraint Solver outputs a staggered daily calendar (e.g., Dose 1: 08:00, Dose 2: 12:00).
