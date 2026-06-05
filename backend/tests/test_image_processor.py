import cv2
import numpy as np
import pytest
from app.services.ocr.image_processor import ImageProcessor

def generate_synthetic_image():
    # Create an empty black image 
    img = np.zeros((150, 400, 3), dtype=np.uint8)

    # Add text
    cv2.putText(
        img, 
        "AMOXICILLIN 500", 
        (30, 80), 
        cv2.FONT_HERSHEY_SIMPLEX, 
        1.5, 
        (255, 255, 255), 
        2
    )
    # Convert to PNG bytes
    _, encoded = cv2.imencode(".png", img)
    return encoded.tobytes()

def test_preprocess_for_ocr_success():
    image_bytes = generate_synthetic_image()
    
    # Process image
    processed_img = ImageProcessor.preprocess_for_ocr(image_bytes)
    
    # Assertions
    assert isinstance(processed_img, np.ndarray)
    assert len(processed_img.shape) == 2  # Must be grayscale/single channel
    assert processed_img.size > 0
    
    # Tesseract expects black text on white background, so background should be white (255)
    # Check that the corners/background are white (255)
    assert processed_img[0, 0] == 255

def test_preprocess_for_ocr_invalid_bytes():
    invalid_bytes = b"not_an_image_content"
    with pytest.raises(ValueError, match="Invalid image file or format"):
        ImageProcessor.preprocess_for_ocr(invalid_bytes)
