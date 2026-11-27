# Smart Parking System using Edge AI

An AI-powered smart parking management system that uses computer vision to detect vacant and occupied parking spaces. The system uses YOLO11s for parking-slot detection and is designed to run AI inference locally on a Raspberry Pi 5.

## Overview

Finding an available parking space can be time-consuming, especially in crowded parking areas. This project aims to simplify parking management by using Artificial Intelligence and Computer Vision to monitor parking-space availability.

A camera captures parking-area footage, OpenCV processes video frames, and the trained YOLO11s model detects whether parking spaces are empty or occupied. The backend manages parking information and communicates with the frontend through REST APIs.

## Key Features

- **AI-Based Parking Detection:** Detects empty and occupied parking spaces using YOLO11s.
- **Real-Time Video Processing:** Uses OpenCV to capture and process camera frames.
- **Edge AI Architecture:** Designed to perform inference locally using Raspberry Pi 5.
- **Web-Based Dashboard:** React-based interface for displaying parking information.
- **Backend API:** Flask REST API for communication between frontend, AI processing, and database.
- **Database Management:** MySQL for storing structured parking-related information.
- **Authentication:** Firebase Authentication for user login and identity management.
- **LED Indicators:** Red and green LEDs are planned to indicate occupied and vacant parking status.

## System Architecture

```text
       Camera Module
             |
             v
       Raspberry Pi 5
             |
             v
           OpenCV
       (Frame Processing)
             |
             v
        YOLO11s Model
             |
             v
   Parking Space Detection
      /             \
   Empty          Occupied
      \             /
       Parking Status
             |
             v
        Flask Backend
             |
       REST API + JSON
             |
       +-----+------+
       |            |
       v            v
     MySQL       React UI
   Database      Dashboard
```

## Technologies Used

| Category | Technologies |
|---|---|
| Programming Language | Python, JavaScript |
| AI/ML | YOLO11s, PyTorch, Ultralytics |
| Computer Vision | OpenCV, NumPy |
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Flask, REST API |
| Database | MySQL |
| Authentication | Firebase Authentication, Firebase Admin SDK |
| Hardware | Raspberry Pi 5, Camera Module, LEDs |
| Development Tools | VS Code, Google Colab / Kaggle |

## AI Model Details

The project uses a custom-trained YOLO11s model to identify parking spaces and classify them into two categories:

- `empty` – Available parking space.
- `occupied` – Parking space occupied by a vehicle.

### Dataset

The model was trained using the MetaPKLot parking dataset.

| Dataset Information | Details |
|---|---|
| Dataset Source | MetaPKLot |
| Total Images Used | 3,600 |
| Training Images | 2,880 |
| Validation Images | 360 |
| Testing Images | 360 |
| Classes | Empty, Occupied |
| Total Bounding Boxes | 192,950 |

The original polygon annotations were converted into YOLO bounding-box format.

### Model Training

- Model: YOLO11s
- Image Size: 960 × 960
- Epochs: 50
- Batch Size: 8
- Training Platform: Kaggle Notebook
- GPU: NVIDIA Tesla T4

### Model Evaluation

The following metrics were obtained on the held-out test dataset:

| Evaluation Metric | Score |
|---|---:|
| Precision | 99.76% |
| Recall | 99.15% |
| mAP@50 | 99.48% |
| mAP@50-95 | 96.32% |

**Note:** These results represent performance on the prepared test dataset. Performance may vary with different camera angles, lighting conditions, parking layouts, and real-world environments.

## Project Structure

```text
Smart-Parking-System/
│
├── backend/
│   ├── models/
│   │   └── best.pt
│   ├── app.py
│   ├── requirements.txt
│   └── ...
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── ml/
│   ├── config/
│   ├── weights/
│   ├── train.py
│   ├── prepare_dataset.py
│   ├── annotate_parking_slots.py
│   └── requirements.txt
│
├── datasets/
│
├── .gitignore
└── README.md
```

*The structure is representative; update filenames to match the actual repository.*

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/RajChauhan2911/smart-Parking-system.git
cd smart-Parking-system
```

### 2. Backend Setup

```bash
cd backend

python -m venv venv
```

Activate the environment on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables and Firebase Admin credentials locally. Never upload private keys or service-account JSON files to GitHub.

Start the Flask application using the appropriate entry-point file in the backend.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

### 4. AI Model Setup

Install the ML dependencies:

```bash
pip install -r ml/requirements.txt
```

Place the trained `best.pt` model in the configured model directory. The model weights are distributed separately and are not included in the Git repository.

## Hardware Components

- Raspberry Pi 5
- Raspberry Pi Camera Module
- Red LED – Occupied indication
- Green LED – Vacant indication
- Current-limiting resistors
- Jumper wires and breadboard

The intended hardware setup connects the camera to the Raspberry Pi for local video processing. GPIO-controlled LEDs can provide visual parking-status indicators.

## Future Improvements

- Improve model generalization across different parking layouts and camera angles.
- Optimize inference speed on Raspberry Pi 5.
- Integrate live parking updates with the web dashboard.
- Complete hardware-level LED status synchronization.
- Enhance parking reservation and management functionality.
- Add support for multiple parking areas and cameras.

## Limitations

- Model performance depends on image quality, camera placement, lighting, and parking layout.
- High test-dataset accuracy does not guarantee equivalent accuracy in every real-world environment.
- Raspberry Pi inference performance requires separate hardware benchmarking.
- The full hardware and software integration should be validated in the target deployment environment.

## Contributors

**Smart Parking System using Edge AI**

Developed as a final-year engineering project.

## License

This project is intended for academic and educational purposes. Add an appropriate open-source license before permitting reuse or redistribution.
