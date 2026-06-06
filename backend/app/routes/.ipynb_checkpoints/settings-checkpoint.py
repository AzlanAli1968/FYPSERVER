from fastapi import APIRouter
from pydantic import BaseModel

from backend.app.services.settings_service import (
    get_settings_from_db,
    settings_to_dict,
    update_settings,
    get_settings_cache,
)


router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


class SettingsUpdateRequest(BaseModel):
    teacher_name: str | None = None
    teacher_email: str | None = None
    department: str | None = None
    phone: str | None = None

    class_name: str | None = None
    class_code: str | None = None
    semester: str | None = None

    attention_threshold: float | None = None
    noise_threshold_db: float | None = None

    phone_alert_enabled: bool | None = None
    email_notifications: bool | None = None

    language: str | None = None
    timezone: str | None = None
    date_format: str | None = None


def dump_payload(payload: SettingsUpdateRequest):
    """
    Works with both Pydantic v1 and v2.
    """
    if hasattr(payload, "model_dump"):
        return payload.model_dump(exclude_unset=True)

    return payload.dict(exclude_unset=True)


@router.get("")
@router.get("/")
def get_settings():
    settings = get_settings_from_db()

    if not settings:
        return {
            "settings": {
                "teacher_name": "Default Teacher",
                "teacher_email": "admin@gmail.com",
                "department": "Computer Science",
                "phone": "",
                "class_name": "AI Classroom",
                "class_code": "CS-001",
                "semester": "Spring 2026",
                "attention_threshold": 70,
                "noise_threshold_db": 70,
                "phone_alert_enabled": True,
                "email_notifications": False,
                "language": "English",
                "timezone": "Asia/Karachi",
                "date_format": "YYYY-MM-DD",
            }
        }

    return {
        "settings": settings_to_dict(settings)
    }


@router.put("")
@router.put("/")
def save_settings(payload: SettingsUpdateRequest):
    data = dump_payload(payload)

    settings = update_settings(data)

    return {
        "message": "Settings updated successfully",
        "settings": settings_to_dict(settings)
    }


@router.get("/public")
@router.get("/public/")
def get_public_settings():
    cache = get_settings_cache()

    return {
        "teacher_name": cache.get("teacher_name", "Default Teacher"),
        "teacher_email": cache.get("teacher_email", "admin@gmail.com"),
        "department": cache.get("department", "Computer Science"),
        "noise_threshold_db": cache.get("noise_threshold_db", 70),
        "attention_threshold": cache.get("attention_threshold", 70),
    }