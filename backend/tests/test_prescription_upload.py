import io
import uuid
import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock

from main import app
from app.infrastructure.db.database import SessionLocal, engine
from app.domain.models.user import Base as UserBase, User, UserRole
from app.domain.models.prescription import Base as PrescriptionBase, Prescription, AnalysisStatus
from app.api.dependencies import get_ocr_service, get_medication_repository
from app.services.ocr.ocr_service import OCRService

# Minimal valid 1x1 PNG for testing upload
MINIMAL_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
    b"\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00\x00"
    b"\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00\x05\x18"
    b"\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
)

client = TestClient(app)

class MockOCRService(OCRService):
    async def extract_drug_from_image(self, image_bytes: bytes, known_drugs: list[str]) -> dict:
        return {
            "extracted_text": "AMOXICILLIN 500MG",
            "matched_drugs": ["AMOXICILLIN"],
            "extracted_tokens": [
                {"text": "AMOXICILLIN", "matched_drug": "AMOXICILLIN", "confidence": 0.95, "is_known": True},
                {"text": "500MG", "matched_drug": None, "confidence": 0.0, "is_known": False}
            ]
        }

@pytest.fixture(autouse=True)
def override_ocr():
    app.dependency_overrides[get_ocr_service] = MockOCRService
    yield
    app.dependency_overrides.clear()

# Unique emails per test run
_unique = uuid.uuid4().hex[:8]
PATIENT_A_EMAIL = f"patient_a_{_unique}@medgraph.ai"
PATIENT_B_EMAIL = f"patient_b_{_unique}@medgraph.ai"
DOCTOR_EMAIL = f"doctor_{_unique}@medgraph.ai"
PASSWORD = "testpassword123"

def setup_module(module):
    """Ensure database schema exists."""
    UserBase.metadata.create_all(bind=engine)
    PrescriptionBase.metadata.create_all(bind=engine)
    
    # Create test users directly in DB
    db = SessionLocal()
    try:
        # Register patient A
        client.post("/api/v1/auth/register", json={
            "email": PATIENT_A_EMAIL,
            "password": PASSWORD,
            "role": "patient"
        })
        # Register patient B
        client.post("/api/v1/auth/register", json={
            "email": PATIENT_B_EMAIL,
            "password": PASSWORD,
            "role": "patient"
        })
        # Register doctor
        client.post("/api/v1/auth/register", json={
            "email": DOCTOR_EMAIL,
            "password": PASSWORD,
            "role": "doctor"
        })
    finally:
        db.close()

def teardown_module(module):
    """Cleanup test users."""
    db = SessionLocal()
    try:
        for email in [PATIENT_A_EMAIL, PATIENT_B_EMAIL, DOCTOR_EMAIL]:
            user = db.query(User).filter(User.email == email).first()
            if user:
                db.delete(user)
        db.commit()
    finally:
        db.close()

def _get_token(email: str) -> str:
    response = client.post("/api/v1/auth/login", json={
        "email": email,
        "password": PASSWORD
    })
    return response.json()["access_token"]

def test_prescription_upload_flow():
    token = _get_token(PATIENT_A_EMAIL)
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Upload valid prescription
    response = client.post(
        "/api/v1/prescriptions/upload",
        files={"image": ("prescription.png", io.BytesIO(MINIMAL_PNG), "image/png")},
        headers=headers
    )
    assert response.status_code == 202
    data = response.json()
    assert data["success"] is True
    prescription_id = data["prescription_id"]

    # 2. Get prescription status/details
    get_resp = client.get(f"/api/v1/prescriptions/{prescription_id}", headers=headers)
    assert get_resp.status_code == 200
    details = get_resp.json()
    assert details["id"] == prescription_id
    assert details["status"] == "PROCESSED"
    assert "AMOXICILLIN" in details["matched_drugs"]
    assert details["extracted_text"] == "AMOXICILLIN 500MG"
    assert "risk_score" in details
    assert "risk_details" in details
    assert "cytoscape_graph" in details
    assert len(details["extracted_tokens"]) == 2
    assert details["extracted_tokens"][0]["text"] == "AMOXICILLIN"
    assert details["extracted_tokens"][0]["is_known"] is True
    assert details["extracted_tokens"][1]["text"] == "500MG"
    assert details["extracted_tokens"][1]["is_known"] is False

    # 3. List patient's prescriptions
    list_resp = client.get("/api/v1/prescriptions/", headers=headers)
    assert list_resp.status_code == 200
    list_data = list_resp.json()
    assert len(list_data["prescriptions"]) >= 1
    assert any(p["id"] == prescription_id for p in list_data["prescriptions"])

def test_upload_invalid_file_type():
    token = _get_token(PATIENT_A_EMAIL)
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        "/api/v1/prescriptions/upload",
        files={"image": ("document.pdf", b"PDF_CONTENT", "application/pdf")},
        headers=headers
    )
    assert response.status_code == 415
    assert "Unsupported file type" in response.json()["detail"]

def test_upload_file_too_large():
    token = _get_token(PATIENT_A_EMAIL)
    headers = {"Authorization": f"Bearer {token}"}

    # Generate content larger than 5MB
    large_bytes = b"0" * (5 * 1024 * 1024 + 1)
    response = client.post(
        "/api/v1/prescriptions/upload",
        files={"image": ("large.png", io.BytesIO(large_bytes), "image/png")},
        headers=headers
    )
    assert response.status_code == 413
    assert "File size exceeds" in response.json()["detail"]

def test_upload_empty_file():
    token = _get_token(PATIENT_A_EMAIL)
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        "/api/v1/prescriptions/upload",
        files={"image": ("empty.png", b"", "image/png")},
        headers=headers
    )
    assert response.status_code == 400
    assert "Uploaded file is completely empty" in response.json()["detail"]

def test_prescription_multi_tenant_isolation():
    token_a = _get_token(PATIENT_A_EMAIL)
    token_b = _get_token(PATIENT_B_EMAIL)
    token_doc = _get_token(DOCTOR_EMAIL)

    # Patient A uploads
    response = client.post(
        "/api/v1/prescriptions/upload",
        files={"image": ("prescription.png", io.BytesIO(MINIMAL_PNG), "image/png")},
        headers={"Authorization": f"Bearer {token_a}"}
    )
    prescription_id = response.json()["prescription_id"]

    # Patient B tries to view Patient A's prescription -> should fail
    get_b_resp = client.get(f"/api/v1/prescriptions/{prescription_id}", headers={"Authorization": f"Bearer {token_b}"})
    assert get_b_resp.status_code == 403
    assert "Not authorized" in get_b_resp.json()["detail"]

    # Doctor tries to view Patient A's prescription -> should succeed
    get_doc_resp = client.get(f"/api/v1/prescriptions/{prescription_id}", headers={"Authorization": f"Bearer {token_doc}"})
    assert get_doc_resp.status_code == 200
    assert get_doc_resp.json()["id"] == prescription_id
