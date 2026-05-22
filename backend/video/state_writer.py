import json
import os
import threading

_lock = threading.Lock()

# 🔒 ABSOLUTE PATH (CRITICAL ON WINDOWS)
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATE_FILE = os.path.join(BASE_DIR, "video", "status.json")

def write_state(state: dict):
    with _lock:
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(state, f, indent=2)

        # 🔍 DEBUG CONFIRMATION
        print("[STATE] status.json updated:", state)



def reset_state():
    """
    Clears frontend-visible status when class ends
    """
    with open(STATE_FILE, "w") as f:
        json.dump({}, f)
