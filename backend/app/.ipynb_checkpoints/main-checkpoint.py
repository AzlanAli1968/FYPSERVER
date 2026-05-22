import threading
import queue
import cv2
import threading
from backend.video.ai_process import ai_process
import uvicorn
import os
from datetime import datetime
from contextlib import asynccontextmanager
from backend.video.audio_process import audio_process, noise_state

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

# Import existing modules
from backend.video.video_process import video_process
from backend.video.ai_process import ai_process
from backend.video.state_reader import read_status
from backend.video.state_writer import reset_state

from backend.app.class_control import (
    start_class,
    stop_class,
    is_class_active
)
# Ensure ClassReport is imported from your updated database.py
from backend.app.database import engine, Base, SessionLocal, ClassReport

# ---------- DATABASE ----------
# This will create the new class_reports table if you deleted the old .db file
Base.metadata.create_all(bind=engine)

# ---------- CONFIG ----------
# Change this in main.py
CAMERAS = {
    "main": "rtsp://127.0.0.1:8554/main",
    "cam2": "rtsp://127.0.0.1:8554/cam2",
}

# Global tracker for session timing
session_info = {"start_time": None}

# Create a separate queue for each camera
frame_queues = {
    cam_id: queue.Queue(maxsize=2) for cam_id in CAMERAS.keys()
}

# ---------- MULTI-CAM SHARED STATE ----------

# These track cross-camera priority and deduplication
cross_cam_tracking = {} 
global_persistent_stats = {}
global_frontend_state = {}
state_lock = threading.Lock()

# ---------- LIFESPAN ----------
@asynccontextmanager
async def lifespan(app: FastAPI):
    print("[SYSTEM] Starting threads")
    
    # 1. Start a video stream thread for EVERY camera
    for cam_id, url in CAMERAS.items():
        t = threading.Thread(
            target=video_process, 
            args=(url, frame_queues[cam_id]), 
            daemon=True
        )
        t.start()
    
    # 2. Start an AI thread for EVERY camera
    priority_index = 0
    for cam_id in CAMERAS.keys():
        # Only the absolute highest priority camera writes the final JSON to disk
        is_primary_writer = (priority_index == 0) 
        
        t_ai = threading.Thread(
            target=ai_process, 
            args=(
                cam_id, 
                frame_queues[cam_id], 
                priority_index, 
                cross_cam_tracking, 
                global_persistent_stats, 
                global_frontend_state, 
                state_lock, 
                is_primary_writer
            ), 
            daemon=True
        )
        t_ai.start()
        priority_index += 1 # 0 is main, 1 is cam_2, etc.
    
    # 3. Start Audio thread
    t_audio = threading.Thread(target=audio_process, daemon=True)
    t_audio.start()
    
    yield
    print("[SYSTEM] Shutting down threads")
    
app = FastAPI(title="AI Class Monitor", lifespan=lifespan)

# ---------- CORS ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

frame_queue = queue.Queue(maxsize=2)

# ---------- MJPEG STREAM ----------
def mjpeg_stream(cam_id: str):
    target_queue = frame_queues.get(cam_id)
    if not target_queue:
        return

    while True:
        try:
            frame = target_queue.get(timeout=1.0)
            _, jpeg = cv2.imencode(".jpg", frame)
            
            yield (
                b"--frame\r\n"
                b"Content-Type: image/jpeg\r\n\r\n"
                + jpeg.tobytes() + 
                b"\r\n"
            )
        except queue.Empty:
            continue

# ---------- ROUTES ----------

@app.get("/video/{cam_id}")
def video_feed(cam_id: str):
    """
    Frontend can now call /video/main, /video/cam_2, etc.
    """
    if cam_id not in frame_queues:
        return {"error": f"Camera '{cam_id}' not found"}
        
    return StreamingResponse(
        mjpeg_stream(cam_id),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )


# ---------- ROUTES ----------

# You might also want a quick helper endpoint to tell the frontend what cameras exist:
@app.get("/cameras")
def get_cameras():
    return {"cameras": list(CAMERAS.keys())}

@app.get("/")
def root():
    return {"message": "Backend running"}



@app.get("/status")
def status():
    data = read_status()
    processed_list = []
    
    for name, info in data.items():
        counts = info.get("counts", {})
        
        # Ensure phone_usage key exists for frontend
        if "phone_usage" not in counts:
            if "phone_usage" in info.get("current_status", []):
                counts["phone_usage"] = 1
            else:
                counts["phone_usage"] = 0
            
        processed_list.append({
            "name": name,
            "current_status": info.get("current_status", ["idle"]),
            "counts": counts,
            "is_present": info.get("is_present", False)
        })
        
    return {
        "status": processed_list,
        "noise": noise_state  # <--- ADD THIS LINE
    }

@app.post("/class/start")
def start_api():
    # Record the start time for the report
    session_info["start_time"] = datetime.now()
    start_class()
    return {"status": "started", "start_time": session_info["start_time"]}

@app.post("/class/stop")
def stop_api():
    # 1. Capture final stats from status.json before resetting everything
    data = read_status()
    end_time = datetime.now()
    start_time = session_info.get("start_time") or end_time
    
    report_list = []
    for name, info in data.items():
        # Compile stats, converting duration floats to clean integer seconds
        report_list.append({
            "name": name,
            "talking": int(info["counts"].get("talking", 0)),
            "phone_usage": int(info["counts"].get("phone_usage", 0)),
            "head_turn": int(info["counts"].get("head_turn", 0)),
            "hand_raised": int(info["counts"].get("hand_raised", 0)) # Stays as count
        })

    # 2. Save the report to the Database
    db = SessionLocal()
    try:
        new_report = ClassReport(
            class_id=f"Session_{start_time.strftime('%Y%m%d_%H%M')}",
            start_time=start_time,
            end_time=end_time,
            student_stats=report_list
        )
        db.add(new_report)
        db.commit()
        db.refresh(new_report)
    except Exception as e:
        print(f"[ERROR] Could not save report: {e}")
    finally:
        db.close()

    # 3. Stop class logic and reset the JSON state
    stop_class()
    reset_state()
    
    # 4. Return the report data to the frontend for immediate display
    return {
        "status": "stopped",
        "duration": str(end_time - start_time).split(".")[0],
        "report": report_list
    }

@app.get("/class/status")
def class_status():
    return {"active": is_class_active()}

if __name__ == "__main__":
# NEW (Change to this)
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)