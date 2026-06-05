# Implementation Roadmap - Mediko Knowledge

This roadmap defines the sequential development phases to construct the **Mediko Knowledge** standalone platform.

---

## Roadmap Diagram
```
┌───────────────────────────────────────┐
│ Phase 1: Ingestion & Verification     │
│ - Supply raw CSV/TSV datasets         │
│ - Seed MongoDB Atlas collections      │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│ Phase 2: Core API REST Routers        │
│ - Implement fuzzy /search endpoints   │
│ - Implement /drugs profiles endpoints │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│ Phase 3: DDI & Graph Services         │
│ - Traversal matrices on interactions  │
│ - Cytoscape.js JSON transformers      │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│ Phase 4: OpenFDA & Redis Proxies      │
│ - Integrate live alerts & recalls     │
│ - Add Redis cache with 24h TTL        │
└──────────────────┬────────────────────┘
                   │
                   ▼
┌───────────────────────────────────────┐
│ Phase 5: UI Researcher Dashboard      │
│ - Build search, profile, and DDI graph│
│ - Integrate analytics charts          │
└───────────────────────────────────────┘
```

---

## Phase 1: Ingestion & Verification
* **Goal**: Fix the broken data symlink and verify database loading.
* **Tasks**:
  1. Replace the broken `./Data -> ../Data` symlink with a physical `/Data` directory.
  2. Populate raw CSV/TSV files into `/Data` (`medicine_details.csv`, `DDI_data.csv`, `meddra_all_se.tsv.gz`).
  3. Run `python seed_atlas.py` to process datasets and load the MongoDB Atlas collections.
  4. Run `python scripts/validate_db.py` to confirm record counts.

## Phase 2: Core API REST Routers
* **Goal**: Implement the primary FastAPI router endpoints.
* **Tasks**:
  1. Create `/api/v1/drugs/search` endpoint using `rapidfuzz` for fuzzy matches.
  2. Create `/api/v1/drugs/{drug_id}` endpoint to fetch brand/generic names and composition sub-documents.
  3. Create `/api/v1/drugs/{drug_id}/side-effects` to fetch UMLS side-effects list.

## Phase 3: DDI & Graph Services
* **Goal**: Expose interaction relationship lookups.
* **Tasks**:
  1. Implement `/api/v1/drugs/{drug_id}/interactions` listing all known interactions for a single drug.
  2. Implement `POST /api/v1/interactions/graph` taking a list of drugs and returning a node/edge Cytoscape-formatted JSON payload.

## Phase 4: OpenFDA & Redis Proxies
* **Goal**: Connect live FDA safety warnings and recalls.
* **Tasks**:
  1. Implement `/api/v1/fda/alerts` fetching warnings from OpenFDA `/drug/label.json`.
  2. Implement `/api/v1/fda/recalls` fetching recall enforcements from OpenFDA `/drug/enforcement.json`.
  3. Integrate the Redis client wrapper to cache OpenFDA payloads with a 24-hour expiration TTL.

## Phase 5: UI Researcher Dashboard
* **Goal**: Build the presentation dashboard for research analytics.
* **Tasks**:
  1. Build a clean React application tailored for researchers (decoupled from MedGraph-Core patient guards and uploads).
  2. Integrate Cytoscape.js graphical display to show drug interaction networks.
  3. Render adverse reaction statistics and recall frequencies using Recharts.
