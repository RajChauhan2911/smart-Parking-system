"""Extract ZIPs, inspect annotations, and convert valid boxes to YOLO format.

This script never invents parking-slot boxes. If the parking files are tabular
sensor data or image-level labels, it reports that and leaves parking detection
unprepared until you add real empty/occupied bounding boxes.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import shutil
import sys
import zipfile
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from xml.etree import ElementTree as ET

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import (
    ANNOTATIONS_DIR,
    CLASS_EMPTY,
    CLASS_OCCUPIED,
    CLASS_PLATE,
    EXTRACTED_DIR,
    ML_DIR,
    PARKING_CLASSES,
    PLATE_CLASSES,
    PROCESSED_DIR,
    REPORTS_DIR,
    VEHICLE_CLASSES_NOT_SLOTS,
    ensure_dirs,
    find_zip_files,
    is_image_file,
    normalize_class_name,
    xyxy_to_yolo,
)


VIDEO_FRAME_RE = re.compile(
    r"(video\d+)[_\-](\d+)",
    re.IGNORECASE,
)


@dataclass
class Box:
    cls: str
    xmin: float
    ymin: float
    xmax: float
    ymax: float
    source: str


@dataclass
class Sample:
    image_path: Path
    boxes: list[Box]
    split_hint: str | None = None
    group_id: str = ""
    md5: str = ""


@dataclass
class DatasetReport:
    zip_summaries: list[dict] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    parking_detection_ready: bool = False
    plate_detection_ready: bool = False
    notes: list[str] = field(default_factory=list)


def safe_extract_dir(zip_path: Path) -> Path:
    name = zip_path.stem
    for ch in '<>:"/\\|?*':
        name = name.replace(ch, "_")
    name = name.strip(" .") or "dataset"
    return EXTRACTED_DIR / name


def extract_zip(zip_path: Path, dest: Path) -> int:
    dest.mkdir(parents=True, exist_ok=True)
    marker = dest / ".extracted_ok"
    if marker.exists() and any(dest.iterdir()):
        return sum(1 for _ in dest.rglob("*") if _.is_file())
    print(f"Extracting {zip_path.name} -> {dest}")
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(dest)
    marker.write_text("ok", encoding="utf-8")
    return sum(1 for _ in dest.rglob("*") if _.is_file())


def file_md5(path: Path, chunk: int = 1024 * 1024) -> str:
    h = hashlib.md5()
    with path.open("rb") as f:
        while True:
            block = f.read(chunk)
            if not block:
                break
            h.update(block)
    return h.hexdigest()


def group_id_for(path: Path) -> str:
    match = VIDEO_FRAME_RE.search(path.name)
    if match:
        return match.group(1).lower()
    return path.stem.lower()


def load_image_size(path: Path) -> tuple[int, int] | None:
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        pass
    try:
        import cv2

        img = cv2.imread(str(path))
        if img is not None:
            h, w = img.shape[:2]
            return w, h
    except Exception:
        pass
    return None


def write_yaml(path: Path, text: str) -> None:
    path.write_text(text, encoding="utf-8")


def inspect_csv_table(path: Path, report: DatasetReport) -> dict:
    with path.open("r", encoding="utf-8-sig", errors="replace") as f:
        reader = csv.reader(f)
        header = next(reader, [])
        rows = list(reader)
    occupancy_col = None
    for col in header:
        if col.lower() in {"occupancy_status", "status", "occupied"}:
            occupancy_col = col
    counts = Counter()
    if occupancy_col:
        idx = header.index(occupancy_col)
        for row in rows:
            if len(row) > idx:
                counts[row[idx]] += 1
    summary = {
        "file": str(path.relative_to(EXTRACTED_DIR)) if EXTRACTED_DIR in path.parents else path.name,
        "kind": "tabular_csv",
        "rows": len(rows),
        "columns": header,
        "occupancy_counts": dict(counts),
        "has_images": False,
        "has_bounding_boxes": False,
    }
    report.warnings.append(
        f"{path.name} is a tabular IIoT/sensor CSV ({len(rows)} rows). "
        "It has occupancy labels as table fields, not parking-slot bounding boxes. "
        "It cannot be used to train YOLO empty/occupied detection."
    )
    report.zip_summaries.append(summary)
    return summary


def parse_voc_xml(xml_path: Path) -> tuple[str, int, int, list[Box]]:
    root = ET.parse(xml_path).getroot()
    filename = (root.findtext("filename") or xml_path.stem).strip()
    size = root.find("size")
    width = int(float(size.findtext("width") or 0)) if size is not None else 0
    height = int(float(size.findtext("height") or 0)) if size is not None else 0
    boxes: list[Box] = []
    for obj in root.findall("object"):
        raw_name = obj.findtext("name") or ""
        bbox = obj.find("bndbox")
        if bbox is None:
            continue
        xmin = float(bbox.findtext("xmin") or 0)
        ymin = float(bbox.findtext("ymin") or 0)
        xmax = float(bbox.findtext("xmax") or 0)
        ymax = float(bbox.findtext("ymax") or 0)
        boxes.append(Box(raw_name, xmin, ymin, xmax, ymax, str(xml_path)))
    # PKLot-style <space occupied="1"> with <rect> or <contour>
    for space in root.findall(".//space"):
        occupied = str(space.get("occupied", "")).strip()
        rect = space.find("rect") or space.find("rotatedRect") or space.find("center")
        xmin = ymin = xmax = ymax = None
        if space.find("rect") is not None:
            r = space.find("rect")
            x = float(r.get("x") or r.findtext("x") or 0)
            y = float(r.get("y") or r.findtext("y") or 0)
            w = float(r.get("w") or r.get("width") or r.findtext("w") or 0)
            h = float(r.get("h") or r.get("height") or r.findtext("h") or 0)
            xmin, ymin, xmax, ymax = x, y, x + w, y + h
        else:
            pts = []
            for pt in space.findall(".//point"):
                pts.append(
                    (
                        float(pt.get("x") or pt.findtext("x") or 0),
                        float(pt.get("y") or pt.findtext("y") or 0),
                    )
                )
            if pts:
                xs = [p[0] for p in pts]
                ys = [p[1] for p in pts]
                xmin, ymin, xmax, ymax = min(xs), min(ys), max(xs), max(ys)
        if xmin is None:
            continue
        cls = CLASS_OCCUPIED if occupied in {"1", "true", "True", "occupied"} else CLASS_EMPTY
        boxes.append(Box(cls, xmin, ymin, xmax, ymax, str(xml_path)))
    return filename, width, height, boxes


def index_images(root: Path) -> dict[str, Path]:
    index: dict[str, Path] = {}
    for path in root.rglob("*"):
        if path.is_file() and is_image_file(path):
            index[path.name.lower()] = path
            index[path.stem.lower()] = path
    return index


def match_image(filename: str, index: dict[str, Path]) -> Path | None:
    key = Path(filename).name.lower()
    if key in index:
        return index[key]
    stem = Path(filename).stem.lower()
    if stem in index:
        return index[stem]
    return None


def collect_tensorflow_csv(csv_path: Path, image_dir: Path, split_hint: str) -> tuple[list[Sample], dict]:
    samples_map: dict[Path, Sample] = {}
    class_counts = Counter()
    invalid = 0
    missing_images = 0
    with csv_path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        rows = list(reader)
    for row in rows:
        filename = (row.get("filename") or "").strip()
        if not filename:
            continue
        image_path = image_dir / filename
        if not image_path.exists():
            missing_images += 1
            continue
        try:
            width = float(row.get("width") or 0)
            height = float(row.get("height") or 0)
            xmin = float(row.get("xmin") or 0)
            ymin = float(row.get("ymin") or 0)
            xmax = float(row.get("xmax") or 0)
            ymax = float(row.get("ymax") or 0)
        except ValueError:
            invalid += 1
            continue
        raw_cls = row.get("class") or ""
        mapped = normalize_class_name(raw_cls)
        if mapped is None:
            if raw_cls.strip().lower() in VEHICLE_CLASSES_NOT_SLOTS:
                invalid += 1
                continue
            invalid += 1
            continue
        if xyxy_to_yolo(xmin, ymin, xmax, ymax, width, height) is None:
            invalid += 1
            continue
        class_counts[mapped] += 1
        sample = samples_map.get(image_path)
        if sample is None:
            sample = Sample(
                image_path=image_path,
                boxes=[],
                split_hint=split_hint,
                group_id=group_id_for(image_path),
            )
            samples_map[image_path] = sample
        sample.boxes.append(Box(mapped, xmin, ymin, xmax, ymax, str(csv_path)))
    stats = {
        "csv": str(csv_path),
        "columns": fieldnames,
        "annotation_rows": len(rows),
        "images_with_boxes": len(samples_map),
        "class_counts": dict(class_counts),
        "invalid_boxes": invalid,
        "missing_images": missing_images,
        "split": split_hint,
    }
    return list(samples_map.values()), stats


def collect_voc_folder(root: Path) -> tuple[list[Sample], dict]:
    xml_files = list(root.rglob("*.xml"))
    images = index_images(root)
    samples: list[Sample] = []
    class_counts = Counter()
    missing_images = 0
    invalid = 0
    unmatched_vehicle = 0
    for xml_path in xml_files:
        try:
            filename, width, height, boxes = parse_voc_xml(xml_path)
        except Exception:
            invalid += 1
            continue
        image_path = match_image(filename, images)
        if image_path is None:
            missing_images += 1
            continue
        size = load_image_size(image_path)
        if size:
            width, height = size
        kept: list[Box] = []
        for box in boxes:
            mapped = normalize_class_name(box.cls)
            if mapped is None:
                if box.cls.strip().lower() in VEHICLE_CLASSES_NOT_SLOTS:
                    unmatched_vehicle += 1
                else:
                    # Keep PKLot empty/occupied already mapped in parse
                    if box.cls in {CLASS_EMPTY, CLASS_OCCUPIED, CLASS_PLATE}:
                        mapped = box.cls
                    else:
                        invalid += 1
                        continue
                if mapped is None:
                    continue
            if xyxy_to_yolo(box.xmin, box.ymin, box.xmax, box.ymax, width, height) is None:
                invalid += 1
                continue
            box.cls = mapped
            kept.append(box)
            class_counts[mapped] += 1
        if not kept:
            continue
        samples.append(
            Sample(
                image_path=image_path,
                boxes=kept,
                group_id=group_id_for(image_path),
            )
        )
    stats = {
        "root": str(root),
        "xml_files": len(xml_files),
        "images_with_boxes": len(samples),
        "class_counts": dict(class_counts),
        "invalid_boxes": invalid,
        "missing_images": missing_images,
        "vehicle_boxes_ignored": unmatched_vehicle,
    }
    return samples, stats


def collect_user_annotations() -> list[Sample]:
    image_dir = ANNOTATIONS_DIR / "parking" / "images"
    label_dir = ANNOTATIONS_DIR / "parking" / "labels"
    if not image_dir.exists():
        return []
    samples: list[Sample] = []
    for image_path in sorted(image_dir.iterdir()):
        if not is_image_file(image_path):
            continue
        label_path = label_dir / f"{image_path.stem}.txt"
        boxes: list[Box] = []
        size = load_image_size(image_path)
        if not size:
            continue
        width, height = size
        if label_path.exists():
            for line in label_path.read_text(encoding="utf-8").splitlines():
                parts = line.strip().split()
                if len(parts) != 5:
                    continue
                cls_id = int(float(parts[0]))
                if cls_id < 0 or cls_id >= len(PARKING_CLASSES):
                    continue
                xc, yc, bw, bh = map(float, parts[1:])
                xmin = (xc - bw / 2) * width
                ymin = (yc - bh / 2) * height
                xmax = (xc + bw / 2) * width
                ymax = (yc + bh / 2) * height
                boxes.append(Box(PARKING_CLASSES[cls_id], xmin, ymin, xmax, ymax, str(label_path)))
        if boxes:
            samples.append(
                Sample(
                    image_path=image_path,
                    boxes=boxes,
                    group_id=group_id_for(image_path),
                )
            )
    return samples


def dedupe_samples(samples: list[Sample]) -> tuple[list[Sample], int]:
    by_hash: dict[str, Sample] = {}
    duplicates = 0
    for sample in samples:
        digest = file_md5(sample.image_path)
        sample.md5 = digest
        if digest in by_hash:
            duplicates += 1
            by_hash[digest].boxes.extend(sample.boxes)
            continue
        by_hash[digest] = sample
    return list(by_hash.values()), duplicates


def split_by_group(samples: list[Sample], train_ratio=0.8, val_ratio=0.1) -> dict[str, list[Sample]]:
    """Keep all frames from the same video/group in one split, but fill splits by image count."""
    import random

    groups: dict[str, list[Sample]] = defaultdict(list)
    for sample in samples:
        groups[sample.group_id or sample.md5 or sample.image_path.stem].append(sample)

    items = list(groups.items())
    rng = random.Random(42)
    rng.shuffle(items)
    # Larger groups first after a light shuffle of equal sizes, so a giant video cannot dump 90% into test.
    items.sort(key=lambda kv: (-len(kv[1]), kv[0]))

    total = len(samples)
    target_train = max(1, int(total * train_ratio))
    target_val = max(1, int(total * val_ratio))
    splits = {"train": [], "val": [], "test": []}

    for _, group_samples in items:
        if len(splits["train"]) < target_train:
            splits["train"].extend(group_samples)
        elif len(splits["val"]) < target_val:
            splits["val"].extend(group_samples)
        else:
            splits["test"].extend(group_samples)

    for name in ("val", "test"):
        if not splits[name] and splits["train"]:
            moved = splits["train"].pop()
            splits[name].append(moved)
    return splits


def export_yolo(task: str, class_names: list[str], splits: dict[str, list[Sample]]) -> Path:
    out_root = PROCESSED_DIR / task
    if out_root.exists():
        shutil.rmtree(out_root)
    name_to_id = {name: i for i, name in enumerate(class_names)}
    counts = {split: Counter() for split in splits}
    images_written = Counter()
    skipped_empty = 0

    for split, samples in splits.items():
        img_dir = out_root / "images" / split
        lbl_dir = out_root / "labels" / split
        img_dir.mkdir(parents=True, exist_ok=True)
        lbl_dir.mkdir(parents=True, exist_ok=True)
        for sample in samples:
            size = load_image_size(sample.image_path)
            if not size:
                continue
            width, height = size
            lines = []
            for box in sample.boxes:
                if box.cls not in name_to_id:
                    continue
                yolo = xyxy_to_yolo(box.xmin, box.ymin, box.xmax, box.ymax, width, height)
                if yolo is None:
                    continue
                lines.append(
                    f"{name_to_id[box.cls]} {yolo[0]:.6f} {yolo[1]:.6f} {yolo[2]:.6f} {yolo[3]:.6f}"
                )
                counts[split][box.cls] += 1
            if not lines:
                skipped_empty += 1
                continue
            dest_img = img_dir / sample.image_path.name
            if dest_img.exists():
                dest_img = img_dir / f"{sample.md5[:8]}_{sample.image_path.name}"
            shutil.copy2(sample.image_path, dest_img)
            (lbl_dir / f"{dest_img.stem}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
            images_written[split] += 1

    yaml_path = ML_DIR / f"data_{task}.yaml"
    yaml_text = (
        f"# Auto-generated by prepare_dataset.py — do not hand-edit class order.\n"
        f"path: {out_root.as_posix()}\n"
        f"train: images/train\n"
        f"val: images/val\n"
        f"test: images/test\n"
        f"names:\n"
        + "".join(f"  {i}: {name}\n" for i, name in enumerate(class_names))
    )
    write_yaml(yaml_path, yaml_text)
    if task == "parking":
        write_yaml(ML_DIR / "data.yaml", yaml_text)
    elif not (ML_DIR / "data.yaml").exists():
        write_yaml(ML_DIR / "data.yaml", yaml_text)

    manifest = {
        "task": task,
        "classes": class_names,
        "images_per_split": dict(images_written),
        "boxes_per_split": {k: dict(v) for k, v in counts.items()},
        "skipped_images_without_valid_boxes": skipped_empty,
        "yaml": str(yaml_path),
    }
    (out_root / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))
    return yaml_path


def inspect_extracted(report: DatasetReport) -> tuple[list[Sample], list[Sample]]:
    plate_samples: list[Sample] = []
    parking_samples: list[Sample] = []

    for extracted in sorted(p for p in EXTRACTED_DIR.iterdir() if p.is_dir()):
        print(f"\nInspecting extracted folder: {extracted.name}")
        csv_files = list(extracted.rglob("*.csv"))
        xml_files = list(extracted.rglob("*.xml"))
        images = [p for p in extracted.rglob("*") if p.is_file() and is_image_file(p)]
        yolo_txt = [
            p
            for p in extracted.rglob("*.txt")
            if p.name not in {"README.dataset.txt", "README.roboflow.txt"}
            and p.parent.name.lower() in {"labels", "label", "obj_train_data"}
        ]

        print(f"  images={len(images)}  csv={len(csv_files)}  xml={len(xml_files)}  yolo_txt={len(yolo_txt)}")

        tensorflow_csvs = []
        tabular_csvs = []
        for csv_path in csv_files:
            with csv_path.open("r", encoding="utf-8-sig", errors="replace") as f:
                header = [h.strip().lower() for h in (next(csv.reader(f), []) or [])]
            if {"filename", "xmin", "ymin", "xmax", "ymax"}.issubset(set(header)):
                tensorflow_csvs.append(csv_path)
            else:
                tabular_csvs.append(csv_path)

        for csv_path in tabular_csvs:
            inspect_csv_table(csv_path, report)

        for csv_path in tensorflow_csvs:
            split_hint = csv_path.parent.name.lower()
            if split_hint not in {"train", "valid", "val", "test"}:
                split_hint = None
            samples, stats = collect_tensorflow_csv(csv_path, csv_path.parent, split_hint or "train")
            report.zip_summaries.append({"kind": "tensorflow_csv", **stats})
            print(f"  TensorFlow CSV {csv_path.name}: {stats}")
            for sample in samples:
                if any(b.cls == CLASS_PLATE for b in sample.boxes):
                    plate_samples.append(
                        Sample(
                            image_path=sample.image_path,
                            boxes=[b for b in sample.boxes if b.cls == CLASS_PLATE],
                            split_hint=sample.split_hint,
                            group_id=sample.group_id,
                        )
                    )
                parking_boxes = [b for b in sample.boxes if b.cls in PARKING_CLASSES]
                if parking_boxes:
                    parking_samples.append(
                        Sample(
                            image_path=sample.image_path,
                            boxes=parking_boxes,
                            split_hint=sample.split_hint,
                            group_id=sample.group_id,
                        )
                    )

        if xml_files:
            samples, stats = collect_voc_folder(extracted)
            report.zip_summaries.append({"kind": "pascal_voc_or_pklot_xml", **stats})
            print(f"  XML annotations: {stats}")
            for sample in samples:
                plate_boxes = [b for b in sample.boxes if b.cls == CLASS_PLATE]
                parking_boxes = [b for b in sample.boxes if b.cls in PARKING_CLASSES]
                if plate_boxes:
                    plate_samples.append(
                        Sample(sample.image_path, plate_boxes, sample.split_hint, sample.group_id)
                    )
                if parking_boxes:
                    parking_samples.append(
                        Sample(sample.image_path, parking_boxes, sample.split_hint, sample.group_id)
                    )

        if images and not tensorflow_csvs and not xml_files and not yolo_txt:
            report.warnings.append(
                f"{extracted.name} contains {len(images)} images but no bounding-box annotations."
            )

    user_parking = collect_user_annotations()
    if user_parking:
        print(f"Found {len(user_parking)} manually annotated parking images.")
        parking_samples.extend(user_parking)
        report.notes.append(
            f"Included {len(user_parking)} images from ml/annotations/parking/."
        )

    return plate_samples, parking_samples


def write_report(report: DatasetReport, extra: dict) -> Path:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    path = REPORTS_DIR / "dataset_report.txt"
    lines = [
        "SMART PARKING DATASET INSPECTION REPORT",
        "=" * 60,
        "",
        "Parking empty/occupied detection ready: "
        + ("YES" if report.parking_detection_ready else "NO"),
        "License-plate detection ready: "
        + ("YES" if report.plate_detection_ready else "NO"),
        "",
        "FINDINGS",
        "-" * 60,
    ]
    for item in report.zip_summaries:
        lines.append(json.dumps(item, indent=2))
        lines.append("")
    if report.warnings:
        lines.append("WARNINGS")
        lines.append("-" * 60)
        lines.extend(f"- {w}" for w in report.warnings)
        lines.append("")
    if report.notes:
        lines.append("NOTES")
        lines.append("-" * 60)
        lines.extend(f"- {n}" for n in report.notes)
        lines.append("")
    lines.append("EXPORT SUMMARY")
    lines.append("-" * 60)
    lines.append(json.dumps(extra, indent=2))
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n" + "\n".join(lines))
    print(f"\nSaved report: {path}")
    return path


def write_placeholder_yaml() -> None:
    text = """# Placeholder only. Parking-slot YOLO data is not available yet.
# Run:  python prepare_dataset.py
# Then annotate slots with:  python annotate_parking_slots.py --source path\\to\\images
path: processed/parking
train: images/train
val: images/val
test: images/test
names:
  0: empty
  1: occupied
"""
    write_yaml(ML_DIR / "data.yaml", text)
    write_yaml(ML_DIR / "data_parking.yaml", text)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract datasets, inspect labels, and convert valid boxes to YOLO."
    )
    parser.add_argument(
        "--force-extract",
        action="store_true",
        help="Re-extract ZIP files even if they were already extracted.",
    )
    args = parser.parse_args()
    ensure_dirs()
    report = DatasetReport()

    zips = find_zip_files()
    if not zips:
        report.warnings.append(
            "No ZIP files found in datasets/ or ml/datasets/. "
            "Put downloaded archives there and run this script again."
        )
    else:
        print("Found ZIP files:")
        for z in zips:
            print(f"  {z}  ({z.stat().st_size / (1024 * 1024):.1f} MB)")
            dest = safe_extract_dir(z)
            if args.force_extract and dest.exists():
                shutil.rmtree(dest)
            extract_zip(z, dest)

    plate_samples, parking_samples = inspect_extracted(report)
    plate_samples, plate_dups = dedupe_samples(plate_samples)
    parking_samples, parking_dups = dedupe_samples(parking_samples)

    extra = {
        "plate_images_after_dedupe": len(plate_samples),
        "plate_duplicate_images_removed": plate_dups,
        "parking_images_after_dedupe": len(parking_samples),
        "parking_duplicate_images_removed": parking_dups,
    }

    if plate_samples:
        plate_box_count = sum(len(s.boxes) for s in plate_samples)
        extra["plate_boxes"] = plate_box_count
        report.plate_detection_ready = plate_box_count > 0
        report.notes.append(
            f"License-plate detection: {len(plate_samples)} unique images, {plate_box_count} boxes."
        )
        splits = split_by_group(plate_samples)
        extra["plate_split_images"] = {k: len(v) for k, v in splits.items()}
        extra["plate_groups"] = len({s.group_id for s in plate_samples})
        export_yolo("plates", PLATE_CLASSES, splits)
    else:
        report.warnings.append("No valid license-plate bounding boxes were found.")

    if parking_samples:
        parking_box_count = sum(len(s.boxes) for s in parking_samples)
        class_counts = Counter(b.cls for s in parking_samples for b in s.boxes)
        extra["parking_boxes"] = parking_box_count
        extra["parking_class_counts"] = dict(class_counts)
        has_both = CLASS_EMPTY in class_counts and CLASS_OCCUPIED in class_counts
        if parking_box_count and has_both:
            report.parking_detection_ready = True
            splits = split_by_group(parking_samples)
            extra["parking_split_images"] = {k: len(v) for k, v in splits.items()}
            export_yolo("parking", PARKING_CLASSES, splits)
        else:
            report.warnings.append(
                "Parking images/labels were found but they do not contain bounding boxes "
                "for BOTH empty and occupied slots. YOLO occupancy detection was not prepared."
            )
            write_placeholder_yaml()
    else:
        report.notes.append(
            "No parking-slot bounding boxes exist in the downloaded files. "
            "Use annotate_parking_slots.py on camera photos of your podium/basement, "
            "then run prepare_dataset.py again."
        )
        write_placeholder_yaml()

    write_report(report, extra)

    print("\nNEXT STEPS")
    if report.plate_detection_ready:
        print("  License plates: python train.py --task plates")
    if report.parking_detection_ready:
        print("  Parking slots:  python train.py --task parking")
    else:
        print("  Parking slots:  python annotate_parking_slots.py --source <folder-of-parking-photos>")
        print("                  python prepare_dataset.py")
        print("                  python train.py --task parking")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
