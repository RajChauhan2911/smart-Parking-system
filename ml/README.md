# ML training for the Smart Parking System

This folder is **separate from the website**. It does not change your Flask backend, Firebase login, MySQL schema, booking API, or React frontend.

The goal is:

1. Detect **empty** (green box) and **occupied** (red box) **parking slots**.
2. Optionally detect **license plates** (orange box).

The parking-slot box must cover the **parking space**, not only the car.

## What your current ZIP files actually contain

Your archives are in `datasets/` at the project root (not `ml/datasets/`). After inspection:

| File | What it is | Can train empty/occupied YOLO? |
| --- | --- | --- |
| `archive (16).zip` | `IIoT_Smart_Parking_Management.csv` — 1000 rows of **sensor / IIoT table data** (`Occupancy_Status` = Occupied/Vacant). **No images, no bounding boxes.** | **No** |
| `archive (17).zip` | Indian number-plate photos + Pascal VOC XML (`number_plate`). About 47 images. | **No** (plates only) |
| `Indian number plate.v2i.tensorflow.zip` | Roboflow number-plate detection (CSV boxes, train/valid/test). 1352 images. | **No** (plates only) |

**Honest conclusion:** you cannot train a reliable empty/occupied **slot detector** from these files. There are no parking-slot bounding boxes. The IIoT CSV occupancy column is not an image label and must not be turned into a whole-image YOLO box.

License-plate detection **can** be prepared and trained from the two plate archives.

## Recommended approach for podium / basement cameras

A Raspberry Pi 5 camera in a basement or podium is usually **fixed**. The correct workflow is:

1. Take photos (or frames) from **that same camera**.
2. Draw a box around **each parking slot** with `annotate_parking_slots.py`. Mark `empty` or `occupied`.
3. Run `prepare_dataset.py` then `train.py --task parking`.
4. Copy `ml/weights/parking_best.pt` to the Pi.

Do **not** treat vehicle detection as occupancy. A car box is smaller than the slot and misses empty slots completely.

Until you annotate slots, you can still train the **plate** model.

## One-time setup (Windows PowerShell)

Open PowerShell in the project folder `c:\smart parking website`.

Python 3.11 is used because Ultralytics is more reliable on it than 3.14.

```powershell
cd "c:\smart parking website"
py -3.11 -m venv ml\.venv
ml\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r ml\requirements.txt
```

If script activation is blocked:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
ml\.venv\Scripts\Activate.ps1
```

You can also call the venv Python without activating:

```powershell
ml\.venv\Scripts\python.exe -m pip install -r ml\requirements.txt
```

## Prepare datasets

Always run commands from the project folder, using the venv Python:

```powershell
cd "c:\smart parking website"
ml\.venv\Scripts\python.exe ml\prepare_dataset.py
```

This will:

- Extract ZIPs from `datasets\`
- Print an inspection report
- Convert **valid plate boxes** to YOLO under `ml\processed\plates\`
- Write `ml\data_plates.yaml`
- Split by **video id** so near-identical frames are less likely to leak across train/val/test
- **Not** create fake empty/occupied boxes

Report file: `ml\reports\dataset_report.txt`

## Train license plates (possible now)

```powershell
cd "c:\smart parking website"
ml\.venv\Scripts\python.exe ml\train.py --task plates
```

Useful options:

```powershell
ml\.venv\Scripts\python.exe ml\train.py --task plates --epochs 35 --imgsz 640 --batch 4
ml\.venv\Scripts\python.exe ml\train.py --task plates --smoke
```

`--smoke` runs **1 epoch** only to check that training starts. Do not deploy smoke weights.

GPU is used automatically if PyTorch CUDA is available; otherwise CPU.

Weights:

- `ml\weights\plates_best.pt`
- Full plots / confusion matrix: `ml\runs\plates_*`

## Annotate parking slots (required for occupancy)

Take photos from the Pi camera (or a phone standing where the Pi will be). Then:

```powershell
cd "c:\smart parking website"
ml\.venv\Scripts\python.exe ml\annotate_parking_slots.py --source "C:\path\to\parking_photos"
```

Keys: drag a box, `e` = empty, `o` = occupied, `u` = undo, `n` = next, `q` = quit.

Saved to `ml\annotations\parking\`.

Then:

```powershell
ml\.venv\Scripts\python.exe ml\prepare_dataset.py
ml\.venv\Scripts\python.exe ml\train.py --task parking
```

Parking training **refuses to start** unless both `empty` and `occupied` boxes exist.

Parking weights: `ml\weights\parking_best.pt`

## Test images

```powershell
cd "c:\smart parking website"
ml\.venv\Scripts\python.exe ml\test_image.py --source "C:\path\to\photo.jpg"
ml\.venv\Scripts\python.exe ml\test_image.py --source "C:\path\to\folder" --random 8
ml\.venv\Scripts\python.exe ml\test_image.py --source 0
ml\.venv\Scripts\python.exe ml\test_image.py --source "C:\path\to\video.mp4"
```

Green = empty, red = occupied, orange = license plate.

Saved drawings: `ml\predictions\`

Each image prints `empty=... occupied=... plates=...`

If parking weights are missing, occupancy counts stay 0 unless you later train them.

Optional weak overlay (not slot occupancy):

```powershell
ml\.venv\Scripts\python.exe ml\test_image.py --source "C:\path\to\photo.jpg" --bootstrap-vehicles
```

## Raspberry Pi 5

Copy these files to the Pi:

- `ml\weights\parking_best.pt` (after you train it)
- `ml\weights\plates_best.pt` (optional)
- `ml\test_image.py` and `ml\common.py`

On the Pi:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install ultralytics opencv-python
python test_image.py --source 0 --parking-weights weights/parking_best.pt
```

Use `yolov8n` (nano). It is the lightweight model this pipeline trains.

Do **not** send license-plate text to the public website or TV display. The website should only show slot empty/occupied counts.

## Using results from the existing backend later

Keep inference on the Pi (or a small Python process). The website already stores slot status in MySQL (`parking_slots.status`). A later, separate step can update that status from occupancy counts. This training pipeline does not change `backend/` or `frontend/`.

## Files

| File | Role |
| --- | --- |
| `prepare_dataset.py` | Extract, inspect, convert to YOLO |
| `annotate_parking_slots.py` | Draw empty/occupied slot boxes |
| `train.py` | Train YOLO with transfer learning |
| `test_image.py` | Test image / folder / webcam / video |
| `data.yaml` | Parking data config (placeholder until you annotate) |
| `data_plates.yaml` | Created by prepare |
| `data_parking.yaml` | Created when parking boxes exist |
| `requirements.txt` | Python packages |
| `weights/` | Best `.pt` files |

Existing trained weights are never overwritten silently; a timestamped backup is created first.
