# backend/video/status_store.py

from threading import Lock

STATUS = {}
LOCK = Lock()


def update_status(name, attention_status, is_distracted):
    with LOCK:
        STATUS[name] = {
            "name": name,
            "attention_status": attention_status,
            "is_distracted": is_distracted
        }


def get_status():
    with LOCK:
        return list(STATUS.values())
