# MedGraph Core — Product Definition

MedGraph Core is a Clinical Decision Support System (CDSS) that allows users to upload a prescription and instantly analyze medication risks, drug-drug conflicts, and get optimized stagger schedules.

---

## 1. Value Proposition & Positioning

- **Tagline**: Upload a prescription and instantly understand medication risks.
- **Problem Statement**: Patients taking multi-drug regimens face high risks of adverse drug-drug interactions (DDIs). Manual risk evaluation by doctors is time-consuming, and patient scheduling of staggered intakes (to avoid interactions) is complex and prone to human error.
- **Solution**: MedGraph Core automates the clinical decision support loop: it ingests physical prescription images, extracts and resolves drug names, queries central drug intelligence APIs, scores regimen risks, and outputs staggered intakes using constraint solvers.

---

## 2. Key Personas & Target Users

1. **Patients / Consumers**: High-risk individuals taking multiple medications daily who need a clear guide on when to take what, and warnings about critical conflicts.
2. **Caretakers / Guardians**: Family members or support networks who monitor patient adherence and receive automated alerts if critical doses are missed.
3. **Medical Professionals (Clinicians/Pharmacists)**: Practitioners who upload regimen lists to verify compatibility before writing a final prescription list.

---

## 3. Core Feature Set (MVP Scope)

### A. Prescription Digitization (OCR)
- Upload prescription image (PNG/JPEG).
- Skew-correction, contrast enhancement (CLAHE), and binarization.
- Character extraction using Tesseract engine.

### B. Drug Name Resolution
- RapidFuzz matching of raw text lines against reference drug directories.
- Resolves typo-heavy OCR output to clean standardized brand/generic names.

### C. Clinical Risk & Interaction Detection
- Submits resolved drug list to **Mediko Knowledge API** to query drug-to-drug interactions.
- Calculates overall regimen hazard rating using exponential decay formula.

### D. Chrono-Staggering Scheduler
- Solves Constraint Satisfaction Problems (CSP) to schedule medication times.
- Minimizes drug interaction overlap by enforcing minimum therapeutic spacing.

### E. Adherence & Escalation Alerting
- Real-time logging of drug intakes.
- Escalates alerts via SMS/Email to designated caretakers when critical doses are missed consecutively.
