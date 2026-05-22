import cv2
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
import time

router = APIRouter()

def mjpeg_generator(shared_frame):
    while True:
        frame = shared_frame.get("frame")
        if frame is None:
            time.sleep(0.05)
            continue

        _, jpeg = cv2.imencode(".jpg", frame)
        yield (
            b"--frame\r\n"
            b"Content-Type: image/jpeg\r\n\r\n" +
            jpeg.tobytes() +
            b"\r\n"
        )

@router.get("/video")
def video_feed(shared_frame=None):
    return StreamingResponse(
        mjpeg_generator(shared_frame),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )
