import cv2
import threading
import time
from .frame_buffer import FrameBuffer


class StreamReader:
    def __init__(self, stream_url: str, buffer: FrameBuffer):
        self.stream_url = stream_url
        self.buffer = buffer
        self.running = False

    def start(self):
        self.running = True
        thread = threading.Thread(target=self._run, daemon=True)
        thread.start()

    def _run(self):
        cap = cv2.VideoCapture(self.stream_url, cv2.CAP_FFMPEG)

        # 🔥 Reduce internal buffering (Windows safe)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)

        if not cap.isOpened():
            print("[ERROR] Cannot open video stream")
            return

        print("[INFO] Video stream started (low-latency mode)")

        while self.running:
            ret, frame = cap.read()

            if not ret:
                time.sleep(0.005)
                continue

            # Always overwrite with newest frame (drop old ones)
            frame = cv2.resize(frame, (960, 540))
            self.buffer.set(frame)

            # 🔥 Tiny sleep to prevent CPU starvation
            time.sleep(0.001)

        cap.release()
