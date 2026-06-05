# System Design Document - Mediko Knowledge

This document presents the system design, data architecture, and module integrations for the **Mediko Knowledge** platform.

---

## 1. Architectural Overview

Mediko Knowledge uses a three-tier architecture structured around a read-heavy pharmaceutical datasets engine.

```
┌────────────────────────────────────────────────────────┐
│               React / Vite Presentation Layer          │
│   ┌───────────────────┐             ┌──────────────┐   │
│   │  Search & Profile │             │ Relationships│   │
│   └─────────┬─────────┘             └──────┬───────┘   │
└─────────────┼──────────────────────────────┼───────────┘
              │ HTTP REST (JSON)             │ Cytoscape
┌─────────────▼──────────────────────────────▼───────────┐
│               FastAPI API Services Layer               │
│   ┌───────────────────┐             ┌──────────────┐   │
│   │    Search API     │             │ Analytics API│   │
│   └─────────┬─────────┘             └──────┬───────┘   │
│   ┌─────────▼─────────┐             ┌──────▼───────┐   │
│   │   OpenFDA Proxy   │             │  DDI Engine  │   │
│   └─────────┬─────────┘             └──────┬───────┘   │
└─────────────┼──────────────────────────────┼───────────┘
              │                              │
        ┌─────▼───────┐                ┌─────▼───────┐
        │ Redis Cache │                │ MongoDB DB  │
        └─────────────┘                └─────────────┘
```

### 1.1. Presentation Layer (Vite + React)
* A specialized dashboard for researchers and data analysts.
* Utilizes **Cytoscape.js** for network representation of drug-drug interactions.
* Renders analytics reports using **Recharts** (demographics, adverse reaction graphs).

### 1.2. Application Layer (FastAPI)
* Implements high-performance, asynchronous endpoints.
* Houses the core deterministic DDI resolution logic and fuzzy search resolvers.
* Interacts with external OpenFDA REST endpoints, proxying safety alerts and recall enforcement logs.

### 1.3. Caching & Persistence Layer
* **MongoDB Atlas (Primary Store)**: Houses the master drugs collection, compositions matrices, Mendeley drug-drug interactions, and side effects.
* **Redis Cache**: Caches outbound OpenFDA requests, heavy aggregation analytics queries, and repeating fuzzy search queries.

---

## 2. Ingestion (ETL) Pipeline Design

The dataset ingestion pipeline is a core technical capability of Mediko Knowledge. It imports, normalizes, and structures raw clinical data into the NoSQL collections.

```
┌────────────────────────┐      ┌────────────────────┐      ┌────────────────────────┐
│  medicine_details.csv  │      │    DDI_data.csv    │      │  meddra_all_se.tsv.gz  │
└──────────┬─────────────┘      └─────────┬──────────┘      └───────────┬────────────┘
           │                              │                             │
           ▼                              ▼                             ▼
┌────────────────────────────────────────────────────────────────────────────────────┐
│                              seed_atlas.py (ETL)                                   │
│  1. Extract active compounds, remove brackets, parse units & dosage amounts        │
│  2. Normalize brand & generic text into lowercase and collapse spaces              │
│  3. Rule-based severity classifier (Mild, Moderate, Severe, Contraindicated)       │
└────────────────────────────────────────┬───────────────────────────────────────────┘
                                         │
                                         ▼
┌────────────────────────────────────────────────────────────────────────────────────┐
│                              MongoDB Atlas (medgraph_ai)                           │
│   ┌───────────────┐     ┌─────────────────────┐     ┌───────────────┐     ┌────────┐   │
│   │    drugs      │     │    compositions     │     │ interactions  │     │  se    │   │
│   └───────────────┘     └─────────────────────┘     └───────────────┘     └────────┘   │
└────────────────────────────────────────────────────────────────────────────────────┘
```

### 2.1. Ingestion Stages
1. **Extraction**: Reads raw text files (`medicine_details.csv` or `medicine_dataset.csv`, `DDI_data.csv`, and `meddra_all_se.tsv.gz`) from the source path.
2. **Text Normalization**: Standardizes character sets, trims spacing padding, converts all chemical naming strings to standard lowercase, and strips registration symbols (e.g. ™, ®).
3. **Compound Composition NLP Extraction**: Parses active ingredient strings (e.g., `"amoxicillin 500mg"`) into structural JSON arrays:
   ```json
   {
     "component": "amoxicillin",
     "amount": "500",
     "unit": "mg"
   }
   ```
4. **Interaction Severity Classification**: Performs keyword checks against interaction descriptions:
   * Keywords: `"contraindicated"`, `"do not combine"` $\rightarrow$ `CONTRAINDICATED`.
   * Keywords: `"severe"`, `"life-threatening"`, `"major"` $\rightarrow$ `SEVERE`.
   * Keywords: `"moderate"`, `"caution"`, `"monitor"` $\rightarrow$ `MODERATE`.
   * Fallback $\rightarrow$ `MILD`.
5. **Bulk Seeding**: Executes `insert_many` operations in 5,000-document batches to seed MongoDB Collections: `drugs`, `compositions`, `interactions`, and `side_effects`.

---

## 3. Component & Service Specifications

### 3.1. Search Service (`drug_matcher.py` / `search_router.py`)
* Leverages Levenshtein distance calculations (via `rapidfuzz` C++ bindings) for typo-tolerant searches.
* Restricts search results via indexed generic/brand fields to ensure sub-10ms response times.

### 3.2. Relationship Engine (`interaction_engine.py` / `graph_transformer.py`)
* Operates in-memory adjacency list lookups on MongoDB records.
* Formats drug networks into Cytoscape.js layouts.

### 3.3. FDA Integration Proxy (New Service)
* Proxies requests to OpenFDA API to retrieve real-time alerts and recalls.
* Integrates a Redis rate limit and TTL cache (24 hours) to avoid hitting OpenFDA rate thresholds.
