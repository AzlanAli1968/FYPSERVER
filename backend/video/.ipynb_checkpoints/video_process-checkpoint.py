import cv2
import time
import os

# THE MAGIC FLAGS: This completely kills the 15-second FFMPEG delay buffer
os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp|fflags;nobuffer|flags;low_delay"

RECONNECT_DELAY = 2.0

def video_process(cam_id, rtsp_url, frame_queue, latest_stream_frames):
    print(f"[VIDEO] Thread started. Target: {rtsp_url}")
    cap = None
    

    while True:
        if cap is None or not cap.isOpened():
            print(f"[VIDEO] Connecting to RTSP: {rtsp_url}")
            cap = cv2.VideoCapture(rtsp_url, cv2.CAP_FFMPEG)
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

            if not cap.isOpened():
                print(f"[VIDEO] Failed to open {rtsp_url}. Retrying in 2s...")
                time.sleep(RECONNECT_DELAY)
                continue
            else:
                print("[VIDEO] Connection established successfully!")

        # 1. ENCODE ONCE HERE (Quality 35 to save massive CPU)
        try:
            _, jpeg = cv2.imencode(".jpg", frame, [int(cv2.IMWRITE_JPEG_QUALITY), 35])
            latest_stream_frames[cam_id] = (time.time(), jpeg.tobytes())
        except Exception:
            pass

        

        ret, frame = cap.read()

        if not ret or frame is None:
            print("[VIDEO] Stream stalled or connection lost. Re-initializing...")
            if cap:
                cap.release()
            cap = None 
            time.sleep(1.0)
            continue

        # 1. ENCODE ONCE HERE (Massive CPU saver)
        try:
            # Optionally shrink the frame slightly for the frontend to save bandwidth
            # small_frame = cv2.resize(frame, (640, 480))
            _, jpeg = cv2.imencode(".jpg", frame, encode_param)
            
            # Store a timestamp + the bytes so the streamer knows when it's new
            latest_stream_frames[cam_id] = (time.time(), jpeg.tobytes())
        except Exception:
            pass

        # 2. AI QUEUE
        if not frame_queue.full():
            try:
                frame_queue.put_nowait(frame)
            except:
                pass
        else:
            try:
                frame_queue.get_nowait()
                frame_queue.put_nowait(frame)
            except:
                pass