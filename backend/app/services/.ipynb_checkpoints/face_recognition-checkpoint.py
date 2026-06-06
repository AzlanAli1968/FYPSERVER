
import os
os.environ["TF_USE_LEGACY_KERAS"] = "1"

from keras_facenet import FaceNet
# ... the rest of your imports and code stay the same
import cv2
import numpy as np
import torch
from ultralytics import YOLO

# =========================================================
# SAFETY
# =========================================================
torch.set_grad_enabled(False)

# =========================================================
# YOLO FACE DETECTOR (LONG RANGE)
# =========================================================

MODEL_PATH = "backend/app/models/yolov8l-face-lindevs.pt"

face_detector = YOLO(MODEL_PATH)

# 🔥 Disable fusion safely (prevents bn AttributeError)
try:
    face_detector.model.fuse = lambda *args, **kwargs: face_detector.model
    print("[YOLO] Face detector fusion disabled")
except Exception as e:
    print("[YOLO] Fusion patch skipped:", e)

# =========================================================
# FACENET EMBEDDER
# =========================================================

embedder = FaceNet()

# =========================================================
# STORAGE (GLOBAL DB)
# =========================================================

known_faces = []   # normalized embeddings
known_names = []   # parallel labels


# =========================================================
# FACE PREPROCESSING (CRITICAL FOR FAR RANGE)
# =========================================================

def enhance_face(face):
    h, w = face.shape[:2]

    # 🔥 Upscale small faces (far range)
    if w < 120:
        scale = 120 / max(w, 1)
        face = cv2.resize(
            face,
            None,
            fx=scale,
            fy=scale,
            interpolation=cv2.INTER_CUBIC
        )

    # 🔥 Contrast normalization
    gray = cv2.cvtColor(face, cv2.COLOR_BGR2GRAY)
    clahe = cv2.createCLAHE(2.0, (8, 8))
    enhanced = clahe.apply(gray)

    return cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR)


# =========================================================
# YOLO FACE DETECTION
# =========================================================

def detect_faces(image):
    """
    Returns list of (x1, y1, x2, y2)
    """
    results = face_detector(image, conf=0.25, iou=0.4, verbose=False)
    boxes = []

    for r in results:
        if r.boxes is None:
            continue

        for b in r.boxes:
            x1, y1, x2, y2 = map(int, b.xyxy[0])
            boxes.append((x1, y1, x2, y2))

    return boxes


# =========================================================
# REGISTER SINGLE IMAGE
# =========================================================

def register_face(img_path, name):
    img = cv2.imread(img_path)
    if img is None:
        print(f"[WARN] Cannot read {img_path}")
        return

    boxes = detect_faces(img)
    if not boxes:
        print(f"[WARN] No face in {img_path}")
        return

    for (x1, y1, x2, y2) in boxes:
        face = img[y1:y2, x1:x2]
        if face.size == 0:
            continue

        face = enhance_face(face)

        emb = embedder.embeddings([face])[0]

        # 🔥 Normalize embedding (VERY IMPORTANT)
        emb = emb / np.linalg.norm(emb)

        known_faces.append(emb)
        known_names.append(name)

        print(f"[FACE] Registered {name} → {os.path.basename(img_path)}")


# =========================================================
# AUTO REGISTER FROM FOLDERS
# =========================================================

def register_all_faces(base_dir):
    print("[FACE] Loading face database...")

    if not os.path.exists(base_dir):
        print(f"[ERROR] Face directory not found: {base_dir}")
        return

    for person in os.listdir(base_dir):
        person_dir = os.path.join(base_dir, person)
        if not os.path.isdir(person_dir):
            continue

        for file in os.listdir(person_dir):
            if file.lower().endswith((".jpg", ".jpeg", ".png")):
                register_face(os.path.join(person_dir, file), person)

    print(f"[FACE] Database ready → {sorted(set(known_names))}")


# =========================================================
# FACE RECOGNITION
# =========================================================

def recognize_face(face_img, threshold=0.55):
    """
    Returns (name, similarity)
    """
    if not known_faces:
        return "Unknown", 0.0

    face = enhance_face(face_img)

    emb = embedder.embeddings([face])[0]
    emb = emb / np.linalg.norm(emb)   # 🔥 normalize

    sims = [
        np.dot(emb, k) for k in known_faces
    ]

    idx = int(np.argmax(sims))
    similarity = sims[idx]

    if similarity >= threshold:
        return known_names[idx], similarity

    return "Unknown", similarity



# =========================================================
# UTILITY: GET REGISTERED STUDENT NAMES
# =========================================================

# =========================================================
# UTILITY: GET REGISTERED STUDENT NAMES
# =========================================================

def get_registered_names():
    """
    Returns list of unique student names registered via known_faces.
    Safe: read-only, does not touch AI logic.
    """
    return sorted(set(known_names))
