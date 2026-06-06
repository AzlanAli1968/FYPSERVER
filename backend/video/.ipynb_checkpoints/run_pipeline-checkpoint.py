# backend/video/run_pipeline.py
from multiprocessing import Process, Manager
import threading
import uvicorn

from backend.video.video_process import video_process
from backend.video.ai_process import ai_process
from backend.app.main import create_app

STREAM_URL = "rtsp://192.168.18.7:8554/stream"

def run_api(shared_state, shared_frame):
    app = create_app(shared_state, shared_frame)
    uvicorn.run(app, host="0.0.0.0", port=8000)

if __name__ == "__main__":
    print("[SYSTEM] Starting backend")

    manager = Manager()
    shared_state = manager.dict()
    shared_frame = manager.dict()
    shared_frame["frame"] = None

    video_p = Process(
        target=video_process,
        args=(STREAM_URL, shared_frame),
        daemon=True
    )

    ai_p = Process(
        target=ai_process,
        args=(shared_frame, shared_state),
        daemon=True
    )

    api_t = threading.Thread(
        target=run_api,
        args=(shared_state, shared_frame),
        daemon=True
    )

    video_p.start()
    ai_p.start()
    api_t.start()

    video_p.join()
