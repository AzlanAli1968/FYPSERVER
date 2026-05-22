import json
import os

BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
STATUS_FILE = os.path.join(BASE_DIR, "video", "status.json")


def read_status():
    if not os.path.exists(STATUS_FILE):
        print("[STATUS_READER] status.json not found at:", STATUS_FILE)
        return {}

    try:
        with open(STATUS_FILE, "r") as f:
            data = json.load(f)
            print("[STATUS_READER] Loaded:", data)
            return data
    except Exception as e:
        print("[STATUS_READER] Error:", e)
        return {}
