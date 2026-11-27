"""Train Ultralytics YOLO models for parking slots or license plates.

Parking training is refused unless prepare_dataset.py found real empty/occupied
bounding boxes. License-plate training uses the converted plate dataset.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import (
    CLASS_EMPTY,
    CLASS_OCCUPIED,
    ML_DIR,
    PROCESSED_DIR,
    RUNS_DIR,
    WEIGHTS_DIR,
    detect_device,
    ensure_dirs,
)


def refuse_if_missing(task: str, yaml_path: Path) -> None:
    images = PROCESSED_DIR / task / "images" / "train"
    labels = PROCESSED_DIR / task / "labels" / "train"
    if not yaml_path.exists() or not images.exists():
        raise SystemExit(
            f"No prepared {task} dataset found.\n"
            "Run this first from the ml folder:\n"
            "  python prepare_dataset.py\n"
            "If this is parking occupancy, you also need empty/occupied slot boxes. "
            "The current ZIP files do not include those. Annotate camera images with:\n"
            "  python annotate_parking_slots.py --source path\\to\\photos"
        )
    n_img = len(list(images.glob("*.*")))
    n_lbl = len(list(labels.glob("*.txt"))) if labels.exists() else 0
    if n_img < 5 or n_lbl < 5:
        raise SystemExit(
            f"{task} dataset is too small to train ({n_img} images, {n_lbl} label files). "
            "Add more annotated images, then run prepare_dataset.py again."
        )
    if task == "parking":
        box_classes = set()
        for txt in labels.glob("*.txt"):
            for line in txt.read_text(encoding="utf-8").splitlines():
                parts = line.split()
                if parts:
                    box_classes.add(int(float(parts[0])))
        if 0 not in box_classes or 1 not in box_classes:
            raise SystemExit(
                "Parking training needs bounding boxes for BOTH classes: "
                f"{CLASS_EMPTY} (0) and {CLASS_OCCUPIED} (1). Found class ids: {sorted(box_classes)}."
            )


def copy_best(run_dir: Path, task: str) -> Path | None:
    WEIGHTS_DIR.mkdir(parents=True, exist_ok=True)
    best = run_dir / "weights" / "best.pt"
    last = run_dir / "weights" / "last.pt"
    src = best if best.exists() else last
    if not src.exists():
        return None
    dest = WEIGHTS_DIR / f"{task}_best.pt"
    if dest.exists():
        stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup = WEIGHTS_DIR / f"{task}_best_backup_{stamp}.pt"
        shutil.copy2(dest, backup)
        print(f"Existing weights kept as backup: {backup}")
    shutil.copy2(src, dest)
    print(f"Saved weights: {dest}")
    return dest


def train_one(task: str, args) -> dict:
    yaml_path = ML_DIR / f"data_{task}.yaml"
    refuse_if_missing(task, yaml_path)

    from ultralytics import YOLO

    device = args.device or detect_device()
    batch = args.batch
    if batch <= 0:
        batch = 8 if device != "cpu" else 4

    print(f"\n=== Training {task} ===")
    print(f"model={args.model}  epochs={args.epochs}  imgsz={args.imgsz}  batch={batch}  device={device}")

    close_mosaic = max(1, min(10, args.epochs // 4 or 1))
    mosaic = 0.8 if task == "plates" else 0.2
    fliplr = 0.35 if task == "plates" else 0.15

    model = YOLO(args.model)
    results = model.train(
        data=str(yaml_path),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=batch,
        device=device,
        project=str(RUNS_DIR),
        name=f"{task}_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
        exist_ok=False,
        pretrained=True,
        patience=args.patience,
        hsv_h=0.015,
        hsv_s=0.45,
        hsv_v=0.40,
        degrees=4.0,
        translate=0.08,
        scale=0.25,
        shear=0.0,
        perspective=0.0,
        flipud=0.0,
        fliplr=fliplr,
        mosaic=mosaic,
        mixup=0.0,
        close_mosaic=close_mosaic,
        workers=args.workers,
        seed=42,
        plots=True,
    )

    run_dir = Path(results.save_dir)
    weights = copy_best(run_dir, task)

    metrics = {}
    try:
        val = model.val(
            data=str(yaml_path),
            split="test",
            imgsz=args.imgsz,
            device=device,
            plots=True,
            project=str(RUNS_DIR),
            name=f"{task}_test_eval",
        )
        metrics = {
            "precision": _metric(val, "mp"),
            "recall": _metric(val, "mr"),
            "mAP50": _metric(val, "map50"),
            "mAP50-95": _metric(val, "map"),
        }
        names = getattr(val, "names", {}) or {}
        box = getattr(val, "box", None)
        per_class = {}
        if box is not None and getattr(box, "ap_class_index", None) is not None:
            for i, cls_id in enumerate(list(box.ap_class_index)):
                label = names.get(int(cls_id), str(cls_id))
                per_class[label] = {
                    "precision": _seq(box.p, i),
                    "recall": _seq(box.r, i),
                    "mAP50": _seq(box.ap50, i),
                    "mAP50-95": _seq(box.ap, i),
                }
        metrics["per_class"] = per_class
    except Exception as exc:
        metrics["eval_error"] = str(exc)
        print(f"Test-set evaluation failed: {exc}")

    summary = {
        "task": task,
        "completed": True,
        "device": device,
        "run_dir": str(run_dir),
        "weights": str(weights) if weights else None,
        "test_metrics": metrics,
    }
    out = run_dir / "eval_summary.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))
    return summary


def _metric(val, attr: str):
    box = getattr(val, "box", None)
    if box is None:
        return None
    value = getattr(box, attr, None)
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _seq(arr, idx: int):
    try:
        return float(arr[idx])
    except Exception:
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Train YOLO parking or license-plate detectors.")
    parser.add_argument(
        "--task",
        choices=["parking", "plates"],
        default="plates",
        help="parking = empty/occupied slots (requires slot boxes). plates = number plates.",
    )
    parser.add_argument("--model", default="yolov8n.pt", help="Ultralytics model, default yolov8n.pt for Raspberry Pi 5.")
    parser.add_argument("--epochs", type=int, default=35)
    parser.add_argument("--patience", type=int, default=10, help="Early stopping patience.")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=0, help="0 = auto (8 GPU / 4 CPU).")
    parser.add_argument("--device", default="", help="Leave empty to auto-detect CUDA, else cpu or 0.")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument(
        "--smoke",
        action="store_true",
        help="1-epoch tiny run to verify the training pipeline, not a real model.",
    )
    args = parser.parse_args()
    ensure_dirs()
    os.chdir(ML_DIR)

    if args.task == "parking":
        print(
            "Primary task selected: parking-slot occupancy detection.\n"
            "This will only start if empty AND occupied bounding boxes exist."
        )
    else:
        print(
            "Training license-plate detection (secondary task).\n"
            "Parking occupancy is NOT trained from number-plate images."
        )

    if args.smoke:
        args.epochs = 1
        args.patience = 1
        print("SMOKE MODE: 1 epoch only. Do not use these weights for deployment.")

    train_one(args.task, args)
    print("\nTraining finished. Open the run folder for plots and confusion matrix.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
