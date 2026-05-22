import cv2
import mediapipe as mp
import numpy as np

mp_face_mesh = mp.solutions.face_mesh
face_mesh = mp_face_mesh.FaceMesh(
    static_image_mode=False,
    max_num_faces=1,
    refine_landmarks=True
)

# 6 key landmark index values
LANDMARKS = {
    "nose": 1,
    "chin": 152,
    "left_eye": 33,
    "right_eye": 263,
    "left_mouth": 61,
    "right_mouth": 291
}


def get_head_pose(face, img_w, img_h):
    """Return yaw, pitch, roll."""
    pts_2d = []
    for idx in LANDMARKS.values():
        lm = face.landmark[idx]
        pts_2d.append([lm.x * img_w, lm.y * img_h])

    pts_2d = np.array(pts_2d, dtype=np.float64)

    pts_3d = np.array([
        [0.0,   0.0,   0.0],      # nose tip
        [0.0, -63.6, -12.5],      # chin
        [-43.3, 32.7, -26.0],     # left eye
        [43.3, 32.7, -26.0],      # right eye
        [-28.9, -28.9, -24.1],    # left mouth
        [28.9, -28.9, -24.1],     # right mouth
    ])

    cam_matrix = np.array([
        [img_w, 0,     img_w / 2],
        [0,     img_w, img_h / 2],
        [0,       0,       1]
    ])

    dist_coeffs = np.zeros((4, 1))

    success, rot_vec, trans_vec = cv2.solvePnP(
        pts_3d, pts_2d, cam_matrix, dist_coeffs, flags=cv2.SOLVEPNP_ITERATIVE
    )

    rot_mat, _ = cv2.Rodrigues(rot_vec)

    pitch, yaw, roll = cv2.RQDecomp3x3(rot_mat)[0]

    return yaw, pitch, roll


# Assuming this code is in your Attention Server file (e.g., attention_server.py)

# Adjust this value! Replace with the raw pitch value you see when looking straight.
# If you don't adjust this, you risk the 'looking down' threshold misfiring.
NEUTRAL_PITCH_OFFSET = -8.0 

def compute_attention_level(frame):
    """Return detailed attention: looking_left/right/down/focused/unknown."""
    h, w = frame.shape[:2]

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = face_mesh.process(rgb)

    if not results.multi_face_landmarks:
        return "unknown"

    face = results.multi_face_landmarks[0]

    yaw, pitch, roll = get_head_pose(face, w, h)

    yaw = float(yaw)
    pitch = float(pitch)

    print(f"Raw pitch value: {pitch:.2f} | Neutral Offset: {NEUTRAL_PITCH_OFFSET}")

    # 1. Calculate RELATIVE Pitch (Calibrate the vertical angle)
    pitch_relative = pitch - NEUTRAL_PITCH_OFFSET
    
    # 2. Define Thresholds
    YAW_THRESHOLD = 15     # Allowed sideways angle
    PITCH_DOWN_THRESHOLD = 10 # Looking down angle (relative to neutral)

    # 3. YAW (Horizontal Look)
    if yaw > YAW_THRESHOLD:
        return "looking_right"
    elif yaw < -YAW_THRESHOLD:
        return "looking_left"

    # 4. PITCH (Vertical Look) - Only check for 'looking down'
    if pitch_relative > PITCH_DOWN_THRESHOLD:
        return "looking_down"
        
    # Any other movement (including upward pitch) that hasn't triggered yaw or pitch_down 
    # is now classified as 'focused'.
    return "focused"