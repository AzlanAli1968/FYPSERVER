import time
import threading
from ultralytics import YOLO

from backend.video.state_writer import write_state
from backend.app.class_control import is_class_active
from backend.app.services.attendance_tracker import update_student_presence
from backend.app.services.attention_v8 import compute_attention, BASE_EVENTS
from backend.app.services.face_recognition import (
    register_all_faces,
    recognize_face,
    detect_faces,
)

# 3.0 seconds is the perfect sweet spot for multi-cam handovers
DISAPPEAR_TIMEOUT = 3.0 
FRAME_SLEEP = 0.002

# Prevents all cameras from running heavy AI math at the exact same millisecond
AI_INFERENCE_LOCK = threading.Lock()

def ai_process(
    cam_id, 
    frame_queue, 
    cam_priority, 
    cross_cam_tracking, 
    global_persistent_stats, 
    global_frontend_state, 
    state_lock, 
    is_primary_writer
):
    print(f"[AI] Started worker for {cam_id} (Priority: {cam_priority})")

    # Only load known faces once globally
    if is_primary_writer:
        register_all_faces("backend/app/static/known_faces")

    # =========================================================================
    # CRITICAL FIX 1: LOCAL TRACKER
    # We must instantiate YOLO here so every camera has its own ByteTrack memory.
    # If cameras share a tracker, the IDs will constantly scramble and reset.
    # =========================================================================
    local_tracker = YOLO("backend/app/models/yolov8n.pt")
    try:
        local_tracker.model.fuse = lambda *args, **kwargs: local_tracker.model
    except Exception:
        pass

    track_id_to_name = {}
    last_seen = {}

    while True:
        if frame_queue.empty() or not is_class_active():
            time.sleep(0.05)
            continue

        # =========================================================================
        # CRITICAL FIX 1: FLUSH THE QUEUE (Fixes the delay/lag)
        # Always grab the absolute newest frame and throw away the old backlog
        # =========================================================================
        frame = None
        while not frame_queue.empty():
            frame = frame_queue.get()
        
        if frame is None:
            continue
            
        now = time.time()
# ---------- 1. INFERENCE LOCK ----------
        with AI_INFERENCE_LOCK:
            # Run local tracker
            results = local_tracker.track(
                frame, persist=True, conf=0.4, iou=0.5, classes=[0], tracker="bytetrack.yaml", verbose=False
            )
            
            bodies = []
            if results and results[0].boxes is not None:
                for box in results[0].boxes:
                    if box.id is not None:
                        x1, y1, x2, y2 = map(int, box.xyxy[0])
                        bodies.append({"id": int(box.id.item()), "bbox": (x1, y1, x2, y2)})

            # =========================================================================
            # CRITICAL FIX 2: RECOGNITION CACHING (Saves the CPU/GPU)
            # Only run heavy face recognition if ByteTrack sees an ID we haven't named yet
            # =========================================================================
            unidentified_bodies = [b for b in bodies if b["id"] not in track_id_to_name]

            if len(unidentified_bodies) > 0:
                faces = detect_faces(frame)
                
                for (fx1, fy1, fx2, fy2) in faces:
                    cx, cy = (fx1 + fx2) // 2, (fy1 + fy2) // 2
                    crop = frame[fy1:fy2, fx1:fx2]
                    if crop.size == 0: continue

                    for b in unidentified_bodies:
                        bx1, by1, bx2, by2 = b["bbox"]
                        if bx1 <= cx <= bx2 and by1 <= cy <= by2:
                            name, _ = recognize_face(crop) # Heavy AI math
                            if name != "Unknown":
                                track_id_to_name[b["id"]] = name
                            break # Found a match, move to next face

                        
            faces = detect_faces(frame)

            # Match Faces to Bodies
            for (fx1, fy1, fx2, fy2) in faces:
                cx, cy = (fx1 + fx2) // 2, (fy1 + fy2) // 2
                crop = frame[fy1:fy2, fx1:fx2]
                if crop.size == 0: continue

                name, _ = recognize_face(crop)
                if name == "Unknown": continue

                for b in bodies:
                    bx1, by1, bx2, by2 = b["bbox"]
                    if bx1 <= cx <= bx2 and by1 <= cy <= by2:
                        track_id_to_name[b["id"]] = name

        # ---------- 2. PRIORITY DEDUPLICATION & MATH ----------
        for b in bodies:
            tid = b["id"]
            if tid not in track_id_to_name: continue

            name = track_id_to_name[tid]

            # =========================================================================
            # CRITICAL FIX 2: MATH ORDER
            # Calculate the delta BEFORE we update last_seen, otherwise delta is 0!
            # =========================================================================
            last_t = last_seen.get(tid, now)
            delta_t = now - last_t
            last_seen[tid] = now  

            with state_lock:
                # Does someone else own this student right now?
                owner_info = cross_cam_tracking.get(name)
                
                if owner_info and owner_info["cam_id"] != cam_id:
                    owner_prio = owner_info["priority"]
                    owner_last_seen = owner_info["last_seen"]
                    
                    # If owned by a HIGHER priority camera, and recently seen -> SKIP
                    if owner_prio < cam_priority and (now - owner_last_seen) < DISAPPEAR_TIMEOUT:
                        continue 
                
                # If we passed the check, THIS camera takes ownership
                cross_cam_tracking[name] = {
                    "cam_id": cam_id, 
                    "priority": cam_priority, 
                    "last_seen": now
                }

            # ---------- 3. PROCESS ATTENTION (Only if we own them) ----------
            with AI_INFERENCE_LOCK:
                mem = compute_attention(name, frame, b["bbox"])
            
            if mem is None: continue

            # ---------- 4. UPDATE GLOBAL STATS ----------
            with state_lock:
                if name not in global_persistent_stats:
                    global_persistent_stats[name] = {
                        "talking": 0.0,
                        "head_turn": 0.0,
                        "hand_raised": 0,
                        "phone_usage": 0.0,
                        "hand_state": False,
                        "hand_cooldown_until": 0.0
                    }

                events = mem.get("events", {})

                # -- Hand Raise Logic --
                hand_is_up_now = events.get("hand_raised", False)
                if hand_is_up_now:
                    if not global_persistent_stats[name]["hand_state"]:
                        global_persistent_stats[name]["hand_state"] = True
                        if now > global_persistent_stats[name]["hand_cooldown_until"]:
                            global_persistent_stats[name]["hand_raised"] += 1
                else:
                    if global_persistent_stats[name]["hand_state"]:
                        global_persistent_stats[name]["hand_state"] = False
                        global_persistent_stats[name]["hand_cooldown_until"] = now + 2.0 

                # -- Duration Logic --
                if events.get("talking"): global_persistent_stats[name]["talking"] += delta_t
                if events.get("head_turn"): global_persistent_stats[name]["head_turn"] += delta_t
                if events.get("phone_usage"): global_persistent_stats[name]["phone_usage"] += delta_t

                # -- Prepare Frontend Status --
                active_now = [k for k in BASE_EVENTS if events.get(k) is True]
                if events.get("phone_usage") is True and "phone_usage" not in active_now:
                    active_now.append("phone_usage")

                global_frontend_state[name] = {
                    "current_status": active_now or ["idle"],
                    "counts": global_persistent_stats[name].copy(),
                    "last_seen": now,
                    "is_present": True,
                }
                update_student_presence(name, True, now)
            
        # ---------- 5. CLEANUP OLD LOCAL TRACKS ----------
        for tid in list(last_seen):
            if now - last_seen[tid] > DISAPPEAR_TIMEOUT:
                last_seen.pop(tid, None)
                track_id_to_name.pop(tid, None)

        # ---------- 6. PRIMARY WRITER DUTIES ----------
        if is_primary_writer:
            with state_lock:
                for name, stats in global_persistent_stats.items():
                    owner = cross_cam_tracking.get(name)
                    # If they are absent from ALL cameras, mark them absent globally
                    if not owner or (now - owner["last_seen"] > DISAPPEAR_TIMEOUT):
                        global_frontend_state[name] = {
                            "current_status": ["absent"],
                            "counts": stats.copy(),
                            "last_seen": None,
                            "is_present": False,
                        }
                        update_student_presence(name, False, now)
                write_state(global_frontend_state)
            
        time.sleep(FRAME_SLEEP)