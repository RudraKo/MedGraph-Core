# Architectural Decision Records (ADR) - Mediko Knowledge

This document logs the core architectural decisions made during the design and extraction of the **Mediko Knowledge** platform.

---

## ADR 1: Isolation of Drug Intelligence Scope (Decoupling from MedGraph-Core)
* **Status**: Approved.
* **Context**: The monolithic `MedGraph-AI` project bundled patient workflow state (prescriptions, scheduling timelines, OCR image processing) with static pharmaceutical datasets. To create two clean repositories, we must separate patient operational state from drug research data.
* **Decision**: Mediko Knowledge will operate entirely as a stateless Drug Intelligence Platform. It will have **no** relational database tables for user schedules, uploads, or alarms. All client requests for prescription ingestion or scheduling remain in `MedGraph-Core`. Mediko Knowledge will expose its datasets solely through read-only search, relationship, and analytics APIs.
* **Consequences**:
  * Clean domain separation.
  * Simple, scalable document store backend (MongoDB).
  * Easier HIPAA compliance (since Mediko Knowledge contains zero Patient Identifiable Information / PHI).

---

## ADR 2: MongoDB Atlas as Primary Document Knowledge Base
* **Status**: Approved.
* **Context**: Drug metadata, active compositions, and side effects are hierarchical, semi-structured documents. A relational database (SQLite/PostgreSQL) requires multi-table joins (e.g. joining drugs, compositions components, and side effects) which degrades query latency on large datasets.
* **Decision**: Store all pharmaceutical reference data in MongoDB Atlas. Collections are: `drugs`, `interactions`, `compositions`, and `side_effects`.
* **Consequences**:
  * High-performance, schema-less JSON storage.
  * Sub-document composition mapping (active ingredient lists nested directly inside drug profiles).
  * Easily clusters and scales horizontally as search demands grow.

---

## ADR 3: OpenFDA Real-Time Proxy with Redis Caching
* **Status**: Approved.
* **Context**: Keeping a local cache of FDA safety alerts and manufacturer recalls risks showing outdated safety warnings. However, querying the OpenFDA REST endpoint on every user request leads to API rate limits (exceeding OpenFDA key limits) and increases page load times.
* **Decision**: Implement a proxy service within FastAPI that fetches safety labels and recalls on demand from OpenFDA, backed by a **Redis cache** using a 24-hour Time-to-Live (TTL) expiration.
* **Consequences**:
  * Real-time compliance updates.
  * Protects OpenFDA API from rate-limiting.
  * Serves cached safety alerts in sub-5ms.

---

## ADR 4: Fast Fuzzy String Matching via RapidFuzz C++ Bindings
* **Status**: Approved.
* **Context**: Text extracted from physical boxes via pytesseract often contains misspellings or optical noise (e.g., `"AM0XIC1LLIN"` instead of `"AMOXICILLIN"`). Standard Levenshtein matchers implemented in pure Python cannot support fuzzy lookups across large datasets with low latency.
* **Decision**: Use `rapidfuzz` (C++ bindings) with a Levenshtein `partial_ratio` scorer for fuzzy resolution, enforcing a minimum match confidence threshold of `0.65`.
* **Consequences**:
  * High-performance, thread-safe fuzzy search operations.
  * Handles substring matches (ignoring dosage metrics like `"500 mg"` appended to chemical names).
