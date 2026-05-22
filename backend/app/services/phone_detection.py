from ultralytics import YOLO

# COCO model (cell phone supported)
phone_model = YOLO("yolov8n.pt")

PHONE_CLASS_ID = 67  # COCO class for cell phone

def detect_phone(frame, conf=0.4):
    """
    Returns True if a phone is detected in the frame
    """
    results = phone_model(frame, conf=conf, verbose=False)

    for r in results:
        if r.boxes is None:
            continue

        for box in r.boxes:
            cls = int(box.cls[0])
            if cls == PHONE_CLASS_ID:
                return True

    return False
