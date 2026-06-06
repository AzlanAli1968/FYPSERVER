import tensorflow as tf
import tensorflow.keras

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
from fastapi.staticfiles import StaticFiles

import time
from fastapi.responses import StreamingResponse


import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

# Import existing modules
from backend.video.video_process import video_process
from backend.video.ai_process import ai_process
from backend.video.state_reader import read_status
from backend.video.state_writer import reset_state
from backend.app.routes.reports import router as reports_router
from backend.app.routes.settings import router as settings_router
from backend.app.services.settings_service import seed_default_settings
from backend.app.models.system_settings import SystemSettings


from backend.app.class_control import (
    start_class,
    stop_class,
    is_class_active
)

from backend.app.class_control import (
    start_class,
    stop_class,
    is_class_active,
    get_active_class_id
)

from backend.app.models.student import Student
from backend.app.models.student_stats import StudentClassStats
from backend.app.models.student_attendance_event import StudentAttendanceEvent
from backend.app.services.attendance_tracker import (
    finalize_attendance_session,
    reset_attendance_session
)

# Ensure ClassReport is imported from your updated database.py
from backend.app.database import engine, Base, SessionLocal, ClassReport

# ---------- DATABASE ----------
# This will create the new class_reports table if you deleted the old .db file
Base.metadata.create_all(bind=engine)

seed_default_settings()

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

latest_stream_frames = {
    cam_id: None for cam_id in CAMERAS.keys()
}

latest_detections = {
    cam_id: [] for cam_id in CAMERAS.keys()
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
            # NEW: Passed cam_id and latest_stream_frames to the args
            args=(cam_id, url, frame_queues[cam_id], latest_stream_frames),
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
    
    audio_stream_url = os.getenv("AUDIO_STREAM_URL", CAMERAS["main"])
    
    t_audio = threading.Thread(
        target=audio_process,
        args=(audio_stream_url,),
        daemon=True
    )

    t_audio.start()
    yield
    print("[SYSTEM] Shutting down threads")
    
app = FastAPI(title="AI Class Monitor", lifespan=lifespan)
app.include_router(reports_router)
app.include_router(settings_router)
app.mount(
    "/static",
    StaticFiles(directory="backend/app/static"),
    name="static"
)


# ---------- CORS ----------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

frame_queue = queue.Queue(maxsize=2)

@app.websocket("/ws/detections/{cam_id}")
async def websocket_detections(websocket: WebSocket, cam_id: str):
    await websocket.accept()
    print(f"[WEBSOCKET] Frontend connected for AI data on {cam_id}")
    try:
        while True:
            data = latest_detections.get(cam_id, [])
            await websocket.send_json({"cam_id": cam_id, "detections": data})
            await asyncio.sleep(0.1) 
    except WebSocketDisconnect:
        print(f"[WEBSOCKET] Frontend disconnected from {cam_id}")# ---------- ROUTES ----------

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
    # CRITICAL FIX: Read from the live RAM dictionary, NOT read_status()
    # This completely eliminates disk I/O lag
    processed_list = []
    
    with state_lock:
        # Clone the dictionary safely
        current_state = {k: dict(v) for k, v in global_frontend_state.items()}
    
    for name, info in current_state.items():
        counts = info.get("counts", {})
        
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
        "noise": noise_state 
    }

@app.post("/class/start")
def start_api():
    result = start_class()

    start_time = result.get("start_time") or datetime.now()
    session_info["start_time"] = start_time

    return {
        "status": "started",
        "class_session_id": result.get("class_session_id"),
        "start_time": start_time
    }

@app.post("/class/stop")
def stop_api():
    active_class_id = get_active_class_id()

    if active_class_id is None:
        return {
            "status": "not_active",
            "message": "No active class is running"
        }

    end_time = datetime.now()
    start_time = session_info.get("start_time") or end_time

    total_duration_seconds = max(
        (end_time - start_time).total_seconds(),
        1
    )

    # Read latest live RAM state instead of old status.json
    with state_lock:
        current_state = {
            name: {
                **info,
                "counts": dict(info.get("counts", {}))
            }
            for name, info in global_frontend_state.items()
        }

    # Finalize IN/OUT attendance
    attendance_results = finalize_attendance_session(end_time)
    attendance_by_name = {
        item["name"]: item for item in attendance_results
    }

    report_list = []

    db = SessionLocal()

    try:
        for name, attendance in attendance_by_name.items():
            student = (
                db.query(Student)
                .filter(Student.full_name == name)
                .first()
            )

            if not student:
                continue

            info = current_state.get(name, {})
            counts = info.get("counts", {})

            stats = (
                db.query(StudentClassStats)
                .filter(
                    StudentClassStats.class_session_id == active_class_id,
                    StudentClassStats.student_id == student.student_id
                )
                .first()
            )

            if not stats:
                stats = StudentClassStats(
                    class_session_id=active_class_id,
                    student_id=student.student_id
                )
                db.add(stats)

            stats.talking_count = int(counts.get("talking", 0))
            stats.head_turn_count = int(counts.get("head_turn", 0))
            stats.hand_raised_count = int(counts.get("hand_raised", 0))

            if hasattr(stats, "phone_usage_count"):
                stats.phone_usage_count = float(counts.get("phone_usage", 0))

            stats.present_duration_seconds = float(
                attendance["present_duration_seconds"]
            )

            stats.attendance_percentage = float(
                attendance["attendance_percentage"]
            )

            stats.attendance_status = attendance["attendance_status"]

            # Save all IN/OUT intervals
            for interval in attendance["intervals"]:
                event = StudentAttendanceEvent(
                    class_session_id=active_class_id,
                    student_id=student.student_id,
                    in_time=interval["in_time"],
                    out_time=interval["out_time"],
                    duration_seconds=float(interval["duration_seconds"])
                )
                db.add(event)

            report_list.append({
                "name": name,

                "talking": int(counts.get("talking", 0)),
                "phone_usage": int(counts.get("phone_usage", 0)),
                "head_turn": int(counts.get("head_turn", 0)),
                "hand_raised": int(counts.get("hand_raised", 0)),

                "present_duration_seconds": int(
                    attendance["present_duration_seconds"]
                ),
                "attendance_percentage": attendance["attendance_percentage"],
                "attendance_status": attendance["attendance_status"],
                "total_class_seconds": int(total_duration_seconds),

                "in_out": [
                    {
                        "in_time": interval["in_time"].strftime("%H:%M:%S"),
                        "out_time": interval["out_time"].strftime("%H:%M:%S"),
                        "duration_seconds": int(interval["duration_seconds"])
                    }
                    for interval in attendance["intervals"]
                ]
            })

        # Save old JSON report too, but now with attendance fields
        new_report = ClassReport(
            class_id=f"Session_{start_time.strftime('%Y%m%d_%H%M')}",
            start_time=start_time,
            end_time=end_time,
            student_stats=report_list
        )

        db.add(new_report)
        db.commit()

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Could not save attendance report: {e}")

    finally:
        db.close()

    # End class session and store total duration
    stop_class(
        end_time=end_time,
        total_duration_seconds=total_duration_seconds
    )

    reset_state()
    reset_attendance_session()

    return {
        "status": "stopped",
        "duration": str(end_time - start_time).split(".")[0],
        "total_duration_seconds": int(total_duration_seconds),
        "report": report_list
    }

@app.get("/class/status")
def class_status():
    return {"active": is_class_active()}

# ---------- MJPEG STREAM ----------
def mjpeg_stream(cam_id: str):
    last_timestamp = 0
    while True:
        stream_data = latest_stream_frames.get(cam_id)
        if stream_data is None:
            time.sleep(0.1)
            continue
            
        frame_time, jpeg_bytes = stream_data
        if frame_time == last_timestamp:
            time.sleep(0.02)
            continue
            
        last_timestamp = frame_time
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n"
            + jpeg_bytes + 
            b"\r\n"
        )

@app.get("/video/{cam_id}")
def video_feed(cam_id: str):
    if cam_id not in frame_queues:
        return {"error": f"Camera '{cam_id}' not found"}
    return StreamingResponse(mjpeg_stream(cam_id), media_type="multipart/x-mixed-replace; boundary=frame")

if __name__ == "__main__":
# NEW (Change to this)
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)