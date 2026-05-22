# backend/app/services/pose_attention.py
import os
import torch

# =====================================================
# RESOLVE PATHS SAFELY
# =====================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODELS_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "models"))

HANDRAISE_MODEL = os.path.join(MODELS_DIR, "handraise.pt")
TALK_MODEL      = os.path.join(MODELS_DIR, "talk.pt")
STAND_MODEL     = os.path.join(MODELS_DIR, "stand.pt")
HEADTURN_MODEL  = os.path.join(MODELS_DIR, "headturnbow.pt")

print("[ATTN] Model directory:", MODELS_DIR)
print("[ATTN] Loading YOLOv5 attention models...")

# =====================================================
# LOAD YOLOv5 MODELS (CORRECT WAY)
# =====================================================

device = "cuda" if torch.cuda.is_available() else "cpu"

handraise_model = torch.hub.load(
    "ultralytics/yolov5", "custom", path=HANDRAISE_MODEL, force_reload=False
).to(device)

talk_model = torch.hub.load(
    "ultralytics/yolov5", "custom", path=TALK_MODEL, force_reload=False
).to(device)

stand_model = torch.hub.load(
    "ultralytics/yolov5", "custom", path=STAND_MODEL, force_reload=False
).to(device)

headturn_model = torch.hub.load(
    "ultralytics/yolov5", "custom", path=HEADTURN_MODEL, force_reload=False
).to(device)

for m in [handraise_model, talk_model, stand_model, headturn_model]:
    m.conf = 0.4
    m.iou = 0.45

print("[ATTN] YOLOv5 attention models loaded successfully")

# =====================================================
# STATE
# =====================================================

_last_label = {}   # track_id → last label


# =====================================================
# MAIN ATTENTION LOGIC
# =====================================================

def compute_attention(track_id, body_crop):
    """
    Returns:
        attentive
        attentive-participating
        distractive-talking
        distractive-stand
        distractive-headturn
    """

    if body_crop is None or body_crop.size == 0:
        return "attentive"

    # ---------- Run detections ----------
    hr = len(handraise_model(body_crop).xyxy[0]) > 0
    tk = len(talk_model(body_crop).xyxy[0]) > 0
    st = len(stand_model(body_crop).xyxy[0]) > 0
    ht = len(headturn_model(body_crop).xyxy[0]) > 0

    # ---------- Priority logic ----------
    if hr:
        label = "attentive-participating"
    elif tk:
        label = "distractive-talking"
    elif st:
        label = "distractive-stand"
    elif ht:
        label = "distractive-headturn"
    else:
        label = "attentive"

    print(
        f"[ATTN] ID={track_id} | "
        f"handraise={hr} talk={tk} stand={st} headturn={ht} → {label}"
    )

    _last_label[track_id] = label
    return label


# =====================================================
# CLEANUP
# =====================================================

def cleanup(track_id):
    if track_id in _last_label:
        print(f"[ATTN] cleanup ID={track_id}")
        _last_label.pop(track_id, None)
