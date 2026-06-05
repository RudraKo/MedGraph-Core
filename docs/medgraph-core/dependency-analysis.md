# MedGraph Core — Dependency Analysis

This document details the external libraries, internal sub-systems, and third-party systems required by MedGraph Core.

---

## 1. Third-Party Libraries (Python Backend)

| Library | Version | Purpose |
|---------|---------|---------|
| `opencv-python-headless` | `>=4.8.0` | Skew-correction, contrast stretching (CLAHE), Otsu thresholding. |
| `pytesseract` | `>=0.3.10` | Wrapper around the local Tesseract 5.x OCR executable. |
| `rapidfuzz` | `>=3.0.0` | Local string distance/similarity matching on tokenized OCR output. |
| `sqlalchemy` | `>=2.0.0` | ORM to connect and manage SQLite operational schemas. |
| `aiosqlite` | `>=0.19.0` | Async driver for SQLite connectivity. |
| `httpx` | `>=0.27.0` | Connection pool client to consume the Mediko Knowledge API. |
| `pyjwt` | `>=2.8.0` | User auth token generation and verification. |
| `bcrypt` | `>=4.1.0` | Hashing passwords in database table. |

---

## 2. Third-Party Libraries (Vite React Frontend)

| Library | Version | Purpose |
|---------|---------|---------|
| `cytoscape` | `>=3.25.0` | Web-gl canvas layout rendering for drug interaction graphs. |
| `react-cytoscapejs` | `>=2.0.0` | React wrapper for Cytoscape.js. |
| `lucide-react` | `>=0.300.0` | Consistent UI iconography. |
| `tailwind-merge` | `>=2.0.0` | Merging style classes dynamically. |

---

## 3. External API System Dependencies

- **Mediko Knowledge REST API**:
  - `URL`: Configured via `MEDIKO_API_URL` environment variable.
  - `Alerts/Fuzzy query endpoints`: Must return structured JSON schemas matching MedGraph Core's DTO contracts.
