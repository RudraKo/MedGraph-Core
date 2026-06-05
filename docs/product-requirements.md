# Product Requirements Document (PRD) - Mediko Knowledge

**Product Name**: Mediko Knowledge  
**Positioning**: A Healthcare Drug Intelligence Platform providing drug intelligence, FDA intelligence, pharmaceutical analytics, drug relationships, and drug metadata exploration.  
**Target Users**: Healthcare Researchers, Data Analysts, Pharma Teams, Students, Medical Professionals.

---

## 1. Product Context & Scope
Mediko Knowledge is a standalone platform designed for pharmaceutical research and drug analytics. It represents the data-intelligence branch extracted from the monolithic `MedGraph-AI` project. It isolates master drug directories, interactions datasets, and adverse events into a high-performance knowledge platform. 

*Note: In accordance with the monolith decomposition rules, all patient-centric workflows (OCR prescription uploads, medication scheduling, patient logs, and guardian alerts) belong exclusively to MedGraph-Core and are out of scope for this platform.*

---

## 2. MVP Feature Definitions

### 2.1. Feature 1: Drug Search
* **Problem**: Healthcare researchers and clinicians need to find canonical drug names from a large pharmaceutical catalog without typing exact chemical structures or spelling brand names perfectly.
* **User**: Medical Professionals, Researchers, Students.
* **Input**: User search string (e.g. `"Aspirn"`, `"Warfarin"`, `"Lipitor"`).
* **Output**: A list of matched drugs with brand names, generic names, and match confidence scores.
* **Required Data**: MongoDB `drugs` collection.
* **Required API**: `GET /api/v1/drugs/search` (supports fuzzy matching using Levenshtein distance).
* **Required Database Tables/Collections**: MongoDB `drugs` collection.
* **Required UI Components**: Search autocomplete input bar, Search results table/grid.
* **Dependencies**: `rapidfuzz` library, MongoDB index on `brand_name` and `generic_name`.
* **Risk**: High query latency if scanning all documents. Must utilize indexed search fields.

### 2.2. Feature 2: Drug Profile
* **Problem**: Researchers require deep access to chemical properties, compositions, active components, and associated side effects of specific drugs in a single consolidated dashboard.
* **User**: Healthcare Researchers, Data Analysts.
* **Input**: Selected drug ID or generic name.
* **Output**: Complete profile containing generic/brand name, drug class, chemical components (ratios/units), and list of adverse reactions.
* **Required Data**: MongoDB `drugs`, `compositions`, and `side_effects` collections.
* **Required API**: `GET /api/v1/drugs/{drug_id}` and `GET /api/v1/drugs/{drug_id}/side-effects`.
* **Required Database Tables/Collections**: MongoDB `drugs`, `compositions`, and `side_effects` collections.
* **Required UI Components**: Drug Profile detail card, Side Effects list component, Composition breakdown chart (pie chart or list).
* **Dependencies**: MongoDB connection, structured composition parsing.
* **Risk**: Incomplete composition array structures. Fallbacks must handle empty data.

### 2.3. Feature 3: Drug Relationships
* **Problem**: Understanding drug-drug interaction (DDI) pathways is critical to pharmaceutical research, requiring query lookups for pair conflicts or full interaction matrices.
* **User**: Medical Professionals, Researchers, Pharma Teams.
* **Input**: Single drug generic name (returns all its DDIs) or list of drugs (returns a pairwise conflict graph).
* **Output**: Graph-structured interaction payload showing conflict nodes, edge severities (mild, moderate, severe, contraindicated), and mechanisms.
* **Required Data**: MongoDB `interactions` collection.
* **Required API**: `GET /api/v1/drugs/{drug_id}/interactions` and `POST /api/v1/interactions/graph`.
* **Required Database Tables/Collections**: MongoDB `interactions` collection.
* **Required UI Components**: Interaction matrix grid, Force-directed network graph (Cytoscape.js), Severity breakdown badge.
* **Dependencies**: Cytoscape.js (frontend), graph-formatting adapter (`graph_transformer.py`).
* **Risk**: Rendering heavy networks (1000+ nodes) causes browser lag. Limit node depth to immediate connections.

### 2.4. Feature 4: FDA Alerts (Safety Communications)
* **Problem**: Researchers lack a consolidated source for real-time safety alerts, warnings, and black box label updates issued by the FDA.
* **User**: Medical Professionals, Pharma Teams.
* **Input**: None (general alerts listing) or Specific drug name query.
* **Output**: Chronological list of FDA safety alerts, warning descriptions, and external reference links.
* **Required Data**: Live OpenFDA `/drug/label.json` endpoint.
* **Required API**: `GET /api/v1/fda/alerts`.
* **Required Database Tables/Collections**: None (direct API query with local cache).
* **Required UI Components**: FDA alerts feed card, Safety level badge (Warning, Black Box, Recall).
* **Dependencies**: OpenFDA external API availability.
* **Risk**: Rate-limiting on OpenFDA API. Implemented with Redis caching proxy (24h TTL).

### 2.5. Feature 5: FDA Recalls
* **Problem**: Drug recalls are issued frequently, but researchers and pharma teams have no automated tool to monitor class recalls of products by manufacturer or batch.
* **User**: Pharma Teams, Data Analysts.
* **Input**: Manufacturer name, drug class, or date filters.
* **Output**: Enforcement report containing recall class (I, II, III), reason for recall, distribution pattern, status, and batch numbers.
* **Required Data**: Live OpenFDA `/drug/enforcement.json` endpoint.
* **Required API**: `GET /api/v1/fda/recalls`.
* **Required Database Tables/Collections**: None (direct API query with local cache).
* **Required UI Components**: Recalls timeline feed, Filter sidebar (Class level, Status), Recall details modal.
* **Dependencies**: OpenFDA external API.
* **Risk**: OpenFDA payload changes. Failures must fallback to a clean mock API state.

### 2.6. Feature 6: Drug Analytics
* **Problem**: Pharma teams and data analysts need population-level statistical views of adverse event reports and interaction frequencies to perform pharmacovigilance studies.
* **User**: Data Analysts, Researchers, Pharma Teams.
* **Input**: Drug name, age ranges, or gender filters.
* **Output**: Aggregate charts mapping adverse event counts, demographic distributions, and interaction severity ratios.
* **Required Data**: MongoDB `side_effects` / OpenFDA `/drug/event.json`.
* **Required API**: `GET /api/v1/analytics/adverse-events`.
* **Required Database Tables/Collections**: MongoDB `side_effects` (local metadata aggregation).
* **Required UI Components**: Recharts bar/line graphs, Severity distribution radar charts.
* **Dependencies**: `recharts` library.
* **Risk**: Aggregating millions of events is extremely slow. Require caching of queries or run pre-computed aggregate pipelines.
