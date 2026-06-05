# MedGraph Core — System Boundaries

This document defines the strict operational boundaries between MedGraph Core and Mediko Knowledge.

---

## 1. Domain & Service Boundaries

```
┌──────────────────────────────────────┐        ┌──────────────────────────────────────┐
│          MEDGRAPH CORE               │        │           MEDIKO KNOWLEDGE           │
│                                      │        │                                      │
│  - Upload & OCR Ingestion            │        │  - Master Drug Dictionary            │
│  - OpenCV Skew/CLAHE Pipeline        │        │  - Active Pharmaceutical Comps       │
│  - RapidFuzz Drug Name Resolution    │        │  - Drug-Drug Interaction Datasets    │
│  - Regimen Risk Exponential Decay    │        │  - Side Effect Registries            │
│  - CSP Schedule Staggering           │        │  - Real-time OpenFDA proxying        │
│  - SQLite Database (Schedules, Logs) │        │  - PostgreSQL Database (Knowledge)   │
│  - React Dashboard App               │        │                                      │
└──────────────────┬───────────────────┘        └──────────────────▲───────────────────┘
                   │                                               │
                   └─────────── HTTP REST Calls ───────────────────┘
                    (Search, Interactions, Adverse events)
```

---

## 2. Database & Data Isolation

### MedGraph Core (Relational Operational DB)
- **Engine**: SQLite (`medgraph.db`)
- **Entities**: Users, Patient Profiles, Prescriptions, Medication Schedules, Adherence Logs, Guardian Alerts.
- **Responsibility**: Manages state, user accounts, uploaded images, and adherence schedules.

### Mediko Knowledge (Master Reference Database)
- **Engine**: PostgreSQL (`mediko_knowledge`)
- **Entities**: Drugs, Compositions, Interactions, Side Effects.
- **Responsibility**: Exposes master drug catalog and interactions via REST API.

---

## 3. Communication Integration Boundaries

- **Direct Database Ingestion**: Prohibited. MedGraph Core is **NOT** allowed to query Mediko's PostgreSQL database directly.
- **API Boundary**: MedGraph Core must consume Mediko Knowledge's REST API endpoints:
  - `GET /api/v1/drugs/search` (used in OCR matching step)
  - `POST /api/v1/interactions/graph` (used in interaction detection step)
  - `GET /api/v1/analytics/adverse-events/{id}` (used in clinical warning screens)
