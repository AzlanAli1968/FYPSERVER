import cv2
import requests
import numpy as np
import time
import os

ATTENTION_URL = os.getenv("ATTENTION_URL", "http://localhost:8001/attention")
SERVER_URL = os.getenv("SERVER_URL", "http://localhost:8000/recognise")

ATTENTION_INTERVAL = 2
DISTRACT_THRESHOLD = 2

if os.getenv("RENDER") == "true":
    cap = None
else:
    cap = cv2.VideoCapture(0)

active_trackers = []
RECOGNITION_INTERVAL = 2  # seconds for unknown faces
attention_state = {}  # tracker_id -> {count, last_check, last_status}


def iou(boxA, boxB):
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[0] + boxA[2], boxB[0] + boxB[2])
    yB = min(boxA[1] + boxA[3], boxB[1] + boxB[3])
    interArea = max(0, xB - xA) * max(0, yB - yA)
    boxAArea = boxA[2] * boxA[3]
    boxBArea = boxB[2] * boxB[3]
    return interArea / float(boxAArea + boxBArea - interArea + 1e-6)


def recognize_faces(frame):
    frame_small = cv2.resize(frame, (320, 240))
    _, img_encoded = cv2.imencode('.jpg', frame_small, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
    files = {'file': ('frame.jpg', img_encoded.tobytes(), 'image/jpeg')}

    try:
        response = requests.post(SERVER_URL, files=files, timeout=5)
        data = response.json()
        detected_faces = []
        for face in data.get("recognized", []):
            x1, y1, x2, y2 = face["bbox"]
            x1 = int(x1 * frame.shape[1] / 320)
            y1 = int(y1 * frame.shape[0] / 240)
            x2 = int(x2 * frame.shape[1] / 320)
            y2 = int(y2 * frame.shape[0] / 240)
            w, h = x2 - x1, y2 - y1
            detected_faces.append({"name": face["name"], "bbox": [x1, y1, w, h]})
        return detected_faces
    except Exception as e:
        print("[ERROR] Recognition failed:", e)
        return []


def check_attention(frame, bbox):
    x, y, w, h = map(int, bbox)
    crop = frame[y:y + h, x:x + w]
    if crop.size == 0:
        return "unknown"
    _, img_encoded = cv2.imencode('.jpg', crop, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
    files = {'file': ('face.jpg', img_encoded.tobytes(), 'image/jpeg')}
    try:
        res = requests.post(ATTENTION_URL, files=files, timeout=5).json()
        return res.get("attention", "unknown")
    except:
        return "unknown"


while True:
    ret, frame = cap.read()
    if not ret:
        continue

    current_time = time.time()

    # ---------------------
    # UPDATE TRACKERS
    # ---------------------
    new_active = []
    for idx, t in enumerate(active_trackers):
        success, bbox = t['tracker'].update(frame)
        if success:
            t['bbox'] = bbox
            t['last_seen'] = current_time
            new_active.append(t)
    active_trackers = new_active

    # ---------------------
    # RUN RECOGNITION
    # ---------------------
    unknown_boxes = [
        t['bbox'] for t in active_trackers
        if t['name'] == "Unknown" and (current_time - t['last_recognized']) > RECOGNITION_INTERVAL
    ]

    detected_faces = []
    if len(active_trackers) == 0 or len(unknown_boxes) > 0:
        detected_faces = recognize_faces(frame)

    # MATCH DETECTIONS WITH TRACKERS
    for face in detected_faces:
        x, y, w, h = face['bbox']
        matched = False
        for t in active_trackers:
            if iou(t['bbox'], [x, y, w, h]) > 0.5:
                t['name'] = face['name']
                t['last_recognized'] = current_time
                matched = True
                break
        if not matched:
            tracker = cv2.TrackerCSRT_create()
            tracker.init(frame, (x, y, w, h))
            active_trackers.append({
                'tracker': tracker,
                'name': face['name'],
                'last_seen': current_time,
                'bbox': [x, y, w, h],
                'last_recognized': current_time
            })

    # ---------------------
    # ATTENTION CHECK
    # ---------------------
    for i, person in enumerate(active_trackers):
        name = person['name']
        bbox = person['bbox']

        if i not in attention_state:
            attention_state[i] = {"count": 0, "last_check": 0, "last_status": "none"}

        if current_time - attention_state[i]["last_check"] >= ATTENTION_INTERVAL:
            status = check_attention(frame, bbox)

            # -------------------
            # NEW LOGIC: treat up/down/forward as focused
            # Only left/right/unknown are distracted
            # -------------------
            focused = status in ["focused", "looking_forward", "looking_up", "looking_down"]
            if not focused:
                attention_state[i]["count"] += 1
            else:
                attention_state[i]["count"] = 0

            attention_state[i]["last_status"] = status
            attention_state[i]["last_check"] = current_time

            print(f"[DEBUG] {name} → Status={status} | Focused={focused} | Count={attention_state[i]['count']}")

        distracted = attention_state[i]["count"] >= DISTRACT_THRESHOLD

        # -------------------
        # DISPLAY
        # -------------------
        display_status = "DISTRACTED" if distracted else "OK"
        color = (0, 0, 255) if distracted else (0, 255, 0)

        x, y, w, h = map(int, bbox)
        cv2.rectangle(frame, (x, y), (x + w, y + h), color, 2)
        cv2.putText(frame, f"{name} ({display_status})",
                    (x, y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)

    cv2.imshow("Face Recognition + Tracking + Attention", frame)
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()
