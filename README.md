# MedGraph Core — Clinical Decision Support System (CDSS)

MedGraph Core is a clinical decision support platform that allows users to upload prescriptions, perform OCR text extraction, resolve medication names, analyze pairwise drug-drug interaction networks, and optimize ingestion schedules.

## Tech Stack
- **Backend**: FastAPI, SQLAlchemy (SQLite), Tesseract 5.x, OpenCV (cv2), NetworkX.
- **Frontend**: React (TypeScript), Vite, Cytoscape.js, TanStack Query, Tailwind CSS.

## Getting Started

### Backend Setup
1. Move to backend: `cd backend`
2. Install dependencies: `pip install -r requirements.txt`
3. Run tests: `pytest`
4. Start server: `uvicorn main:app --reload`

### Frontend Setup
1. Move to frontend: `cd frontend`
2. Install dependencies: `npm install`
3. Build check: `npm run build`
4. Start development server: `npm run dev`
