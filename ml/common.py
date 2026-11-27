"""Shared paths and helpers for the ML training/inference scripts."""

from __future__ import annotations

import argparse
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
ML_DIR = Path(__file__).resolve().parent

DATASET_SEARCH_DIRS = [
    PROJECT_ROOT / "datasets",
    ML_DIR / "datasets",
]

EXTRACTED_DIR = ML_DIR / "extracted"
PROCESSED_DIR = ML_DIR / "processed"
WEIGHTS_DIR = ML_DIR / "weights"
RUNS_DIR = ML_DIR / "runs"
PREDICTIONS_DIR = ML_DIR / "predictions"
REPORTS_DIR = ML_DIR / "reports"
ANNOTATIONS_DIR = ML_DIR / "annotations"
CONFIG_DIR = ML_DIR / "config"

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

CLASS_EMPTY = "empty"
CLASS_OCCUPIED = "occupied"
CLASS_PLATE = "license_plate"

PARKING_CLASSES = [CLASS_EMPTY, CLASS_OCCUPIED]
PLATE_CLASSES = [CLASS_PLATE]

# BGR colors for OpenCV drawing
BOX_COLORS = {
    CLASS_EMPTY: (40, 200, 40),
    CLASS_OCCUPIED: (40, 40, 230),
    CLASS_PLATE: (0, 165, 255),
}

PLATE_NAME_ALIASES = {
    "license_plate",
    "licence_plate",
    "number_plate",
    "numberplate",
    "num_plate",
    "plate",
    "licenseplate",
    "number-plate",
}

PARKING_EMPTY_ALIASES = {"empty", "vacant", "free", "available", "unoccupied"}
PARKING_OCCUPIED_ALIASES = {"occupied", "busy", "taken", "full"}

# Do NOT map generic vehicle classes onto parking-slot occupancy.
VEHICLE_CLASSES_NOT_SLOTS = {
    "car",
    "vehicle",
    "truck",
    "bus",
    "motorcycle",
    "motorbike",
    "auto",
    "van",
}


def ensure_dirs() -> None:
    for path in (
        EXTRACTED_DIR,
        PROCESSED_DIR,
        WEIGHTS_DIR,
        RUNS_DIR,
        PREDICTIONS_DIR,
        REPORTS_DIR,
        ANNOTATIONS_DIR,
        CONFIG_DIR,
        ANNOTATIONS_DIR / "parking" / "images",
        ANNOTATIONS_DIR / "parking" / "labels",
    ):
        path.mkdir(parents=True, exist_ok=True)


def find_zip_files() -> list[Path]:
    zips: list[Path] = []
    seen = set()
    for folder in DATASET_SEARCH_DIRS:
        if not folder.is_dir():
            continue
        for path in sorted(folder.glob("*.zip")):
            key = path.resolve()
            if key not in seen:
                seen.add(key)
                zips.append(path)
    return zips


def is_image_file(path: Path) -> bool:
    return path.suffix.lower() in IMAGE_EXTENSIONS


def normalize_class_name(raw: str) -> str | None:
    name = (raw or "").strip().lower().replace(" ", "_").replace("-", "_")
    if name in PLATE_NAME_ALIASES:
        return CLASS_PLATE
    if name in PARKING_EMPTY_ALIASES:
        return CLASS_EMPTY
    if name in PARKING_OCCUPIED_ALIASES:
        return CLASS_OCCUPIED
    return None


def xyxy_to_yolo(
    xmin: float,
    ymin: float,
    xmax: float,
    ymax: float,
    width: float,
    height: float,
) -> tuple[float, float, float, float] | None:
    if width <= 0 or height <= 0:
        return None
    xmin = max(0.0, min(float(xmin), width))
    ymin = max(0.0, min(float(ymin), height))
    xmax = max(0.0, min(float(xmax), width))
    ymax = max(0.0, min(float(ymax), height))
    if xmax <= xmin or ymax <= ymin:
        return None
    bw = xmax - xmin
    bh = ymax - ymin
    xc = xmin + bw / 2.0
    yc = ymin + bh / 2.0
    return (
        xc / width,
        yc / height,
        bw / width,
        bh / height,
    )


def detect_device() -> str:
    try:
        import torch

        if torch.cuda.is_available():
            return "0"
    except Exception:
        pass
    return "cpu"


def add_common_args(parser: argparse.ArgumentParser) -> None:
    parser.add_argument(
        "--project-root",
        type=Path,
        default=PROJECT_ROOT,
        help="Project root folder (normally auto-detected).",
    )
