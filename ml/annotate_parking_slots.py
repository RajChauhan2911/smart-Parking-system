"""Draw empty/occupied parking-slot boxes on camera images.

Use this because the downloaded parking ZIP is a sensor CSV, not slot boxes.
The boxes you draw should cover the parking space, not only the car.

Keys
  left-click drag : draw a box
  e               : mark last box empty (green)
  o               : mark last box occupied (red)
  u               : undo last box
  n / Enter       : save and next image
  s               : save current image
  q / Esc         : quit
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import cv2

sys.path.insert(0, str(Path(__file__).resolve().parent))

from common import (
    ANNOTATIONS_DIR,
    BOX_COLORS,
    CLASS_EMPTY,
    CLASS_OCCUPIED,
    IMAGE_EXTENSIONS,
    PARKING_CLASSES,
    ensure_dirs,
    is_image_file,
    xyxy_to_yolo,
)


class SlotAnnotator:
    def __init__(self, image_bgr):
        self.original = image_bgr
        self.display = image_bgr.copy()
        self.boxes: list[tuple[str, tuple[int, int, int, int]]] = []
        self.drawing = False
        self.start = (0, 0)
        self.current_cls = CLASS_EMPTY

    def on_mouse(self, event, x, y, flags, param):
        if event == cv2.EVENT_LBUTTONDOWN:
            self.drawing = True
            self.start = (x, y)
        elif event == cv2.EVENT_MOUSEMOVE and self.drawing:
            self.redraw(temp=(self.start[0], self.start[1], x, y))
        elif event == cv2.EVENT_LBUTTONUP:
            self.drawing = False
            x1, y1 = self.start
            box = (min(x1, x), min(y1, y), max(x1, x), max(y1, y))
            if box[2] - box[0] > 8 and box[3] - box[1] > 8:
                self.boxes.append((self.current_cls, box))
            self.redraw()

    def redraw(self, temp=None):
        self.display = self.original.copy()
        for cls, (x1, y1, x2, y2) in self.boxes:
            color = BOX_COLORS[cls]
            cv2.rectangle(self.display, (x1, y1), (x2, y2), color, 2)
            cv2.putText(
                self.display,
                cls,
                (x1, max(20, y1 - 8)),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                color,
                2,
            )
        if temp:
            x1, y1, x2, y2 = temp
            color = BOX_COLORS[self.current_cls]
            cv2.rectangle(self.display, (x1, y1), (x2, y2), color, 1)
        hint = f"class={self.current_cls}  boxes={len(self.boxes)}  [e]mpty [o]ccupied [u]ndo [s]ave [n]ext [q]uit"
        cv2.putText(
            self.display,
            hint,
            (10, 24),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2,
        )
        cv2.imshow("Annotate parking slots", self.display)

    def set_last_class(self, cls: str):
        self.current_cls = cls
        if self.boxes:
            box = self.boxes[-1][1]
            self.boxes[-1] = (cls, box)
        self.redraw()


def collect_images(source: Path) -> list[Path]:
    if source.is_file() and is_image_file(source):
        return [source]
    if source.is_dir():
        files = [p for p in sorted(source.iterdir()) if p.suffix.lower() in IMAGE_EXTENSIONS]
        return files
    raise SystemExit(f"No images found at {source}")


def save_sample(image_path: Path, image_bgr, boxes: list[tuple[str, tuple[int, int, int, int]]]) -> None:
    if not boxes:
        print(f"Skipped (no boxes): {image_path.name}")
        return
    img_dir = ANNOTATIONS_DIR / "parking" / "images"
    lbl_dir = ANNOTATIONS_DIR / "parking" / "labels"
    img_dir.mkdir(parents=True, exist_ok=True)
    lbl_dir.mkdir(parents=True, exist_ok=True)
    dest = img_dir / image_path.name
    cv2.imwrite(str(dest), image_bgr)
    h, w = image_bgr.shape[:2]
    lines = []
    for cls, (x1, y1, x2, y2) in boxes:
        yolo = xyxy_to_yolo(x1, y1, x2, y2, w, h)
        if yolo is None:
            continue
        cls_id = PARKING_CLASSES.index(cls)
        lines.append(f"{cls_id} {yolo[0]:.6f} {yolo[1]:.6f} {yolo[2]:.6f} {yolo[3]:.6f}")
    (lbl_dir / f"{dest.stem}.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Saved {dest.name}  ({len(lines)} slots)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Manually draw empty/occupied parking slot boxes.")
    parser.add_argument("--source", required=True, help="Image file or folder of podium/basement photos.")
    args = parser.parse_args()
    ensure_dirs()
    images = collect_images(Path(args.source))
    if not images:
        raise SystemExit("No images to annotate.")

    print(f"Annotating {len(images)} images. Draw the PARKING SLOT, not just the car.")
    cv2.namedWindow("Annotate parking slots", cv2.WINDOW_NORMAL)

    for image_path in images:
        image = cv2.imread(str(image_path))
        if image is None:
            print(f"Could not read {image_path}")
            continue
        tool = SlotAnnotator(image)
        cv2.setMouseCallback("Annotate parking slots", tool.on_mouse)
        tool.redraw()
        while True:
            key = cv2.waitKey(20) & 0xFF
            if key in {ord("e"), ord("E")}:
                tool.set_last_class(CLASS_EMPTY)
            elif key in {ord("o"), ord("O")}:
                tool.set_last_class(CLASS_OCCUPIED)
            elif key in {ord("u"), ord("U")}:
                if tool.boxes:
                    tool.boxes.pop()
                tool.redraw()
            elif key in {ord("s"), ord("S")}:
                save_sample(image_path, image, tool.boxes)
            elif key in {ord("n"), ord("N"), 13}:
                save_sample(image_path, image, tool.boxes)
                break
            elif key in {ord("q"), ord("Q"), 27}:
                cv2.destroyAllWindows()
                print("Stopped annotation. Run: python prepare_dataset.py")
                return 0
    cv2.destroyAllWindows()
    print("Done. Run: python prepare_dataset.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
