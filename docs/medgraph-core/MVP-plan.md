# MedGraph Core — MVP Implementation Plan

This document outlines the phased build strategy for the MedGraph Core MVP.

---

## 1. Phased Roadmap

### Phase 1: Data Model & Auth Core
- **SQLite Engine**: Initialize Async SQLite engine and define SQLAlchemy ORM models (`User`, `Prescription`, `MedicationSchedule`, `AdherenceLog`).
- **User Authentication**: Write signup, login, and token decoding endpoints.

### Phase 2: OpenCV & OCR Ingestion Service
- **Pre-processing Engine**: Write an image filters helper (skew alignment, CLAHE, Otsu binarization).
- **Tesseract Worker**: Write the async OCR extractor using Celery or simple background tasks.

### Phase 3: Fuzzy Matching & API Gateway
- **Mediko API Client**: Implement HTTP clients that integrate with the remote Mediko Knowledge endpoints.
- **RapidFuzz Matcher**: Construct the tokenized matcher resolving OCR text to registered drug objects.

### Phase 4: Risk Strategy & CSP Solver
- **Hazard Scorer**: Apply the exponential decay math scoring regimen risks.
- **Constraint Solver**: Write the staggering calendar generator.

### Phase 5: React Dashboard Integration
- **Prescription Upload Widget**: Interactive drop-zone supporting previewing and loading states.
- **Cytoscape Graph Canvas**: Renders regimen conflicts.
- **Stagger Schedule Calendar**: Interactive timeline letting patients mark doses as "taken" or "skipped".
