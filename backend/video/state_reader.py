import json
import os

# Use the same absolute path logic as your writer for consistency
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATUS_FILE = os.path.join(BASE_DIR, "video", "status.json")

def read_status():
    if not os.path.exists(STATUS_FILE):
        return {}

    try:
        with open(STATUS_FILE, "r") as f:
            data = json.load(f)
            
            # SANITIZATION: Ensure every student has the phone_usage key
            for name in data:
                if "counts" in data[name]:
                    if "phone_usage" not in data[name]["counts"]:
                        data[name]["counts"]["phone_usage"] = 0
            return data
    except Exception:
        return {}