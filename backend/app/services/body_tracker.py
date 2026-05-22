import cv2
from ultralytics import YOLO
import torch

# =========================================================
# SAFETY
# =========================================================

torch.set_grad_enabled(False)

# =========================================================
# LOAD YOLOv8 PERSON MODEL (WITH TRACKING)
# =========================================================

PERSON_MODEL_PATH = "yolov8n.pt"  # make sure file exists locally

person_model = YOLO(PERSON_MODEL_PATH)

# Disable fuse safely (prevents bn crash on some installs)
try:
    person_model.model.fuse = lambda *args, **kwargs: person_model.model
    print("[YOLO] Body detector fusion disabled")
except Exception:
    pass

print("[YOLO] Body tracker loaded")

# =========================================================
# BODY DETECTION + TRACKING
# =========================================================

def detect_and_track_bodies(frame, frame_count):
    """
    Returns:
    [
        {
            "id": int,
            "bbox": (x1, y1, x2, y2),
            "centroid": (cx, cy)
        }
    ]
    """

    results = person_model.track(
        frame,
        persist=True,
        conf=0.4,
        iou=0.5,
        classes=[0],              # class 0 = person
        tracker="bytetrack.yaml",
        verbose=False
    )

    bodies = []

    if not results or results[0].boxes is None:
        return bodies

    for box in results[0].boxes:
        if box.id is None:
            continue

        tid = int(box.id.item())
        x1, y1, x2, y2 = map(int, box.xyxy[0])

        cx = (x1 + x2) // 2
        cy = (y1 + y2) // 2

        bodies.append({
            "id": tid,
            "bbox": (x1, y1, x2, y2),
            "centroid": (cx, cy)
        })

    return bodies
