"""Test trained (or bootstrap) detectors on an image, folder, webcam, or video.

Examples (from the ml folder, after activating the venv):
  python test_image.py --source path\\to\\photo.jpg
  python test_image.py --source path\\to\\folder --random 8
  python test_image.py --source 0
  python test_image.py --source path\\to\\video.mp4 --no-show
"""

from __future__ import annotations

import argparse
import os
import random
import sys
from pathlib import Path

import cv2

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import (
    BOX_COLORS,
    CLASS_EMPTY,
    CLASS_OCCUPIED,
    CLASS_PLATE,
    IMAGE_EXTENSIONS,
    ML_DIR,
    PREDICTIONS_DIR,
    WEIGHTS_DIR,
    detect_device,
    ensure_dirs,
    is_image_file,
)


COCO_VEHICLE_IDS = {2, 3, 5, 7}  # car, motorcycle, bus, truck


def list_images(source: Path) -> list[Path]:
    if source.is_file() and is_image_file(source):
        return [source]
    if source.is_dir():
        return [p for p in source.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS]
    raise SystemExit(f"Not an image or folder: {source}")


def resolve_weight(task: str, explicit: str | None) -> Path | None:
    if explicit:
        path = Path(explicit)
        return path if path.exists() else None
    candidate = WEIGHTS_DIR / f"{task}_best.pt"
    return candidate if candidate.exists() else None


def load_model(weights: Path, device: str):
    from ultralytics import YOLO

    return YOLO(str(weights)), device


def iou(a, b) -> float:
    ax1, ay1, ax2, ay2 = a
    bx1, by1, bx2, by2 = b
    ix1, iy1 = max(ax1, bx1), max(ay1, by1)
    ix2, iy2 = min(ax2, bx2), min(ay2, by2)
    iw, ih = max(0.0, ix2 - ix1), max(0.0, iy2 - iy1)
    inter = iw * ih
    if inter <= 0:
        return 0.0
    area_a = max(0.0, ax2 - ax1) * max(0.0, ay2 - ay1)
    area_b = max(0.0, bx2 - bx1) * max(0.0, by2 - by1)
    return inter / (area_a + area_b - inter + 1e-6)


def draw_box(image, xyxy, label: str, conf: float | None = None):
    x1, y1, x2, y2 = [int(v) for v in xyxy]
    color = BOX_COLORS.get(label, (200, 200, 200))
    text = label if conf is None else f"{label} {conf:.2f}"
    cv2.rectangle(image, (x1, y1), (x2, y2), color, 2)
    (tw, th), _ = cv2.getTextSize(text, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
    cv2.rectangle(image, (x1, y1 - th - 8), (x1 + tw + 6, y1), color, -1)
    cv2.putText(
        image,
        text,
        (x1 + 3, y1 - 6),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        (255, 255, 255),
        2,
    )


def predict_yolo(model, frame, conf: float, device: str, class_filter: set[str] | None = None):
    results = model.predict(frame, conf=conf, device=device, verbose=False)
    detections = []
    for result in results:
        names = result.names
        if result.boxes is None:
            continue
        for box in result.boxes:
            cls_id = int(box.cls[0])
            label = names.get(cls_id, str(cls_id))
            if class_filter and label not in class_filter:
                continue
            xyxy = box.xyxy[0].tolist()
            score = float(box.conf[0])
            detections.append((label, score, xyxy))
    return detections


def summarize(dets) -> tuple[int, int, int]:
    empty = sum(1 for label, _, _ in dets if label == CLASS_EMPTY)
    occupied = sum(1 for label, _, _ in dets if label == CLASS_OCCUPIED)
    plates = sum(1 for label, _, _ in dets if label == CLASS_PLATE)
    return empty, occupied, plates


def process_frame(frame, parking_model, plate_model, coco_model, args, device: str):
    detections = []
    if parking_model is not None:
        detections.extend(
            predict_yolo(
                parking_model,
                frame,
                args.conf,
                device,
                {CLASS_EMPTY, CLASS_OCCUPIED},
            )
        )
    if plate_model is not None:
        plate_dets = predict_yolo(plate_model, frame, args.conf, device)
        for label, score, xyxy in plate_dets:
            detections.append((CLASS_PLATE if label != CLASS_PLATE else label, score, xyxy))

    bootstrap_note = None
    if parking_model is None and coco_model is not None and args.bootstrap_vehicles:
        vehicles = []
        results = coco_model.predict(frame, conf=max(args.conf, 0.35), device=device, verbose=False)
        for result in results:
            if result.boxes is None:
                continue
            for box in result.boxes:
                if int(box.cls[0]) in COCO_VEHICLE_IDS:
                    vehicles.append(box.xyxy[0].tolist())
        bootstrap_note = (
            "No trained parking-slot model. Vehicle boxes are shown only as a weak "
            "bootstrap and are NOT parking-slot occupancy detections."
        )
        for xyxy in vehicles:
            draw_box(frame, xyxy, "vehicle_not_slot",  None)

    for label, score, xyxy in detections:
        draw_box(frame, xyxy, label, score)

    empty, occupied, plates = summarize(detections)
    banner = f"empty={empty}  occupied={occupied}  license_plate={plates}"
    cv2.rectangle(frame, (0, 0), (frame.shape[1], 36), (20, 20, 20), -1)
    cv2.putText(frame, banner, (10, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (255, 255, 255), 2)
    return frame, empty, occupied, plates, bootstrap_note


def save_image(path: Path, image) -> Path:
    PREDICTIONS_DIR.mkdir(parents=True, exist_ok=True)
    dest = PREDICTIONS_DIR / path.name
    cv2.imwrite(str(dest), image)
    return dest


def main() -> int:
    parser = argparse.ArgumentParser(description="Visualize parking-slot and plate detections.")
    parser.add_argument("--source", required=True, help="Image, folder, video path, or webcam index (0).")
    parser.add_argument("--parking-weights", default="")
    parser.add_argument("--plate-weights", default="")
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--random", type=int, default=0, help="If source is a folder, test this many random images.")
    parser.add_argument("--no-show", action="store_true", help="Save images without opening a window.")
    parser.add_argument("--bootstrap-vehicles", action="store_true", help="Show COCO vehicle boxes if no parking model exists.")
    args = parser.parse_args()
    ensure_dirs()
    os.chdir(ML_DIR)
    device = detect_device()

    parking_path = resolve_weight("parking", args.parking_weights or None)
    plate_path = resolve_weight("plates", args.plate_weights or None)

    parking_model = plate_model = coco_model = None
    if parking_path:
        parking_model, _ = load_model(parking_path, device)
        print(f"Loaded parking model: {parking_path}")
    else:
        print(
            "No parking-slot weights in ml/weights/parking_best.pt. "
            "Empty/occupied slot detection is unavailable until you annotate and train."
        )
    if plate_path:
        plate_model, _ = load_model(plate_path, device)
        print(f"Loaded plate model: {plate_path}")
    else:
        print("No license-plate weights in ml/weights/plates_best.pt yet.")

    if parking_model is None and plate_model is None:
        if args.bootstrap_vehicles:
            from ultralytics import YOLO

            coco_model = YOLO("yolov8n.pt")
            print("Loaded yolov8n.pt COCO model for optional vehicle overlay only.")
        else:
            raise SystemExit(
                "No trained weights found.\n"
                "Prepare and train plates first:\n"
                "  python prepare_dataset.py\n"
                "  python train.py --task plates\n"
                "Or pass --bootstrap-vehicles to overlay generic vehicle boxes (not slot occupancy)."
            )

    source = args.source
    if source.isdigit():
        cap = cv2.VideoCapture(int(source))
        if not cap.isOpened():
            raise SystemExit(f"Could not open webcam {source}")
        print("Webcam mode. Press q to quit.")
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            vis, empty, occupied, plates, note = process_frame(
                frame, parking_model, plate_model, coco_model, args, device
            )
            print(f"empty={empty} occupied={occupied} plates={plates}")
            if note:
                print(note)
            if not args.no_show:
                cv2.imshow("Smart parking inference", vis)
                if cv2.waitKey(1) & 0xFF in {ord("q"), 27}:
                    break
        cap.release()
        cv2.destroyAllWindows()
        return 0

    path = Path(source)
    if path.suffix.lower() in {".mp4", ".avi", ".mov", ".mkv"}:
        cap = cv2.VideoCapture(str(path))
        if not cap.isOpened():
            raise SystemExit(f"Could not open video {path}")
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            vis, empty, occupied, plates, _ = process_frame(
                frame, parking_model, plate_model, coco_model, args, device
            )
            print(f"empty={empty} occupied={occupied} plates={plates}")
            if not args.no_show:
                cv2.imshow("Smart parking inference", vis)
                if cv2.waitKey(1) & 0xFF in {ord("q"), 27}:
                    break
        cap.release()
        cv2.destroyAllWindows()
        return 0

    images = list_images(path)
    if not images:
        raise SystemExit(f"No images found in {path}")
    if args.random > 0 and len(images) > args.random:
        images = random.sample(images, args.random)

    for image_path in images:
        frame = cv2.imread(str(image_path))
        if frame is None:
            print(f"Could not read {image_path}")
            continue
        vis, empty, occupied, plates, note = process_frame(
            frame, parking_model, plate_model, coco_model, args, device
        )
        dest = save_image(image_path, vis)
        print(f"{image_path.name}: empty={empty} occupied={occupied} plates={plates} -> {dest}")
        if note:
            print(note)
        if not args.no_show:
            cv2.imshow("Smart parking inference", vis)
            key = cv2.waitKey(0) & 0xFF
            if key in {ord("q"), 27}:
                break
    cv2.destroyAllWindows()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
