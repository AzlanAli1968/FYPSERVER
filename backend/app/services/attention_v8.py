import time
import cv2
import numpy as np
from ultralytics import YOLO
from backend.app.services.phone_detection import detect_phone
import mediapipe as mp

print("[ATTN] Loading YOLOv8 pose model...")
pose_model = YOLO("yolov8n-pose.pt")

mp_face = mp.solutions.face_mesh.FaceMesh(
    static_image_mode=False,
    max_num_faces=1,
    refine_landmarks=True,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5,
)

# =========================================================
# CONFIG (TUNABLE) - OPTIMIZED FOR SENSITIVITY
# =========================================================
CONFIRM_FRAMES = {
    "hand_raised": 1,  # Reduced from 6 to 2 for instant count
    "talking": 1,      # Reduced from 6
    "head_turn": 1,    # Reduced from 4
    "phone_usage": 1,  # Needs a few frames to be sure it's a phone
}

COOLDOWN_SECONDS = {
    "hand_raised": 0.02,
    "talking": 0.02,
    "head_turn": 0.02,
    "phone_usage": 0.02, # High cooldown so it doesn't spam +1 while they use it
}

BASE_EVENTS = ["hand_raised", "talking", "head_turn", "phone_usage"]

# =========================================================
# GLOBAL MEMORY
# =========================================================
_state = {}


def init_person(name):
    if name not in _state:
        _state[name] = {
            "last_seen": time.time(),
            "events": {k: False for k in BASE_EVENTS},
            "confirm": {k: 0 for k in BASE_EVENTS},
            "last_trigger": {k: 0.0 for k in BASE_EVENTS},
            "yaw_history": [],
        }
        print(f"[ATTN] init person={name}")


def compute_attention(name, frame, body_bbox):
    init_person(name)
    mem = _state[name]
    now = time.time()
    mem["last_seen"] = now

    # 1. Reset ONLY the current frame flags and the '_start' trigger flags
    for k in BASE_EVENTS:
        mem["events"][k] = False
        mem["events"][f"{k}_start"] = False

    bx1, by1, bx2, by2 = body_bbox
    person = frame[by1:by2, bx1:bx2]
    if person.size == 0:
        return mem

    ph, pw, _ = person.shape

    # ================= PHONE =================
    if detect_phone(person):
        mem["events"]["phone_usage"] = True

    # ================= HAND RAISE =================
    pose = pose_model(person, verbose=False)[0]
    if pose.keypoints is not None and len(pose.keypoints) > 0:
        kpts = pose.keypoints.xy[0]
        if len(kpts) > 10:
            shoulder_y = (kpts[5][1] + kpts[6][1]) / 2
            wrist_y = min(kpts[9][1], kpts[10][1])

            # Logic: If wrist is significantly above shoulders
            if wrist_y > 0 and wrist_y < shoulder_y - 15:
                mem["events"]["hand_raised"] = True

    # ================= FACE =================
    rgb = cv2.cvtColor(person, cv2.COLOR_BGR2RGB)
    res = mp_face.process(rgb)

    if res.multi_face_landmarks:
        lm = res.multi_face_landmarks[0].landmark

        # ---------- TALKING ----------
        mouth_open = np.linalg.norm(
            np.array([lm[13].x * pw, lm[13].y * ph]) -
            np.array([lm[14].x * pw, lm[14].y * ph])
        ) / ph
        if mouth_open > 0.002:
            mem["events"]["talking"] = True

        # ---------- HEAD TURN ----------
        left_eye_x, right_eye_x, nose_x = lm[33].x, lm[263].x, lm[1].x
        eye_center_x = (left_eye_x + right_eye_x) / 2
        face_width = abs(right_eye_x - left_eye_x)

        if face_width > 0:
            yaw_ratio = abs(nose_x - eye_center_x) / face_width
            mem["yaw_history"].append(yaw_ratio)
            if len(mem["yaw_history"]) > 5: mem["yaw_history"].pop(0)
            avg_yaw = sum(mem["yaw_history"]) / len(mem["yaw_history"])
            if avg_yaw > 0.18:
                mem["events"]["head_turn"] = True

    # =================================================
    # CONFIRM + TRIGGER LOGIC (UPDATED)
    # =================================================
# =================================================
    # CONFIRM + TRIGGER LOGIC (INSTANT MODE)
    # =================================================
    for k in CONFIRM_FRAMES:
        if mem["events"][k]:
            mem["confirm"][k] += 1
        else:
            mem["confirm"][k] = 0

        if (
            mem["confirm"][k] >= CONFIRM_FRAMES[k] 
            and (now - mem["last_trigger"][k]) > COOLDOWN_SECONDS[k]
        ):
            mem["events"][f"{k}_start"] = True
            mem["last_trigger"][k] = now
            mem["confirm"][k] = 0  
            print(f"[TRIGGER] {k} count +1 for {name}")

    return mem