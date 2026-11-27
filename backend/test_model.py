from ultralytics import YOLO
from pathlib import Path

# Get the folder containing this Python file
BASE_DIR = Path(__file__).resolve().parent

MODEL_PATH = BASE_DIR / "models" / "best.pt"
IMAGE_PATH = BASE_DIR / "Screenshot 2026-10-07 233757.png"

print("Model:", MODEL_PATH)
print("Image:", IMAGE_PATH)

# Check files
if not MODEL_PATH.exists():
    print("ERROR: best.pt not found")
    exit()

if not IMAGE_PATH.exists():
    print("ERROR: test image not found")
    exit()

# Load model
model = YOLO(str(MODEL_PATH))

print("\nModel loaded successfully")
print("Classes:", model.names)

# Run prediction
results = model.predict(
    source=str(IMAGE_PATH),
    imgsz=960,
    conf=0.25,
    save=True
)

print("\nPrediction completed.")

# Print detections
for result in results:
    for box in result.boxes:
        cls = int(box.cls[0])
        conf = float(box.conf[0])

        print(
            f"Class: {model.names[cls]} | "
            f"Confidence: {conf:.2f}"
        )

print("\nAnnotated result saved by Ultralytics.")