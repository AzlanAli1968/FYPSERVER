import cv2
import time
import os

# Forces TCP for RTSP (Crucial for stability)
os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp"

RECONNECT_DELAY = 2.0

def video_process(rtsp_url, frame_queue):
    print(f"[VIDEO] Thread started. Target: {rtsp_url}")
    
    cap = None

    while True:
        # 1. INITIALIZE CONNECTION
        if cap is None or not cap.isOpened():
            print(f"[VIDEO] Connecting to RTSP: {rtsp_url}") # Debugging: verify this matches MediaMTX
            
            # FIX: Changed 'url' to 'rtsp_url'
            cap = cv2.VideoCapture(rtsp_url, cv2.CAP_FFMPEG)
            
            # Lower buffer to reduce latency
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

            if not cap.isOpened():
                print(f"[VIDEO] Failed to open {rtsp_url}. Retrying in 2s...")
                time.sleep(RECONNECT_DELAY)
                continue
            else:
                print("[VIDEO] Connection established successfully!")

        # 2. READ FRAME
        ret, frame = cap.read()

        # 3. HANDLE FAILURE / STALL
        if not ret or frame is None:
            print("[VIDEO] Stream stalled or connection lost. Re-initializing...")
            if cap:
                cap.release()
            cap = None 
            time.sleep(1.0)
            continue

        # 4. PUSH TO QUEUE
        if not frame_queue.full():
            try:
                frame_queue.put_nowait(frame)
            except:
                pass
        else:
            # Drop old frame to keep feed fresh
            try:
                frame_queue.get_nowait()
                frame_queue.put_nowait(frame)
            except:
                pass