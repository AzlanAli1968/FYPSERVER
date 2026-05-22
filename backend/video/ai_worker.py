import threading
import time
import cv2
from .frame_buffer import FrameBuffer

class AIWorker:
    def __init__(self, buffer: FrameBuffer, fps=1):
        self.buffer = buffer
        self.interval = 1 / fps
        self.running = False

    def start(self):
        self.running = True
        thread = threading.Thread(target=self._run, daemon=True)
        thread.start()

    def _run(self):
        print("[INFO] AI worker started")

        while self.running:
            frame = self.buffer.get()
            if frame is not None:
                # 🔴 TEMP: just show frame (debug)
                cv2.imshow("AI Worker View", frame)
                cv2.waitKey(1)

                # 👉 LATER we plug:
                # - face detection
                # - recognition
                # - attention

            time.sleep(self.interval)

    def stop(self):
        self.running = False
