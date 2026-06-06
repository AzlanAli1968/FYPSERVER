from datetime import datetime

from backend.app.database import SessionLocal
from backend.app.models.system_settings import SystemSettings


DEFAULT_SETTINGS_ID = 1


_settings_cache = {
    "noise_threshold_db": 70,
    "attention_threshold": 70,
    "teacher_name": "Default Teacher",
    "teacher_email": "admin@gmail.com",
    "department": "Computer Science",
}


def settings_to_dict(settings: SystemSettings):
    return {
        "id": settings.id,

        "teacher_name": settings.teacher_name,
        "teacher_email": settings.teacher_email,
        "department": settings.department,
        "phone": settings.phone,

        "class_name": settings.class_name,
        "class_code": settings.class_code,
        "semester": settings.semester,

        "attention_threshold": settings.attention_threshold,
        "noise_threshold_db": settings.noise_threshold_db,

        "phone_alert_enabled": settings.phone_alert_enabled,
        "email_notifications": settings.email_notifications,

        "language": settings.language,
        "timezone": settings.timezone,
        "date_format": settings.date_format,

        "updated_at": settings.updated_at.isoformat() if settings.updated_at else None,
    }


def seed_default_settings():
    db = SessionLocal()

    try:
        existing = (
            db.query(SystemSettings)
            .filter(SystemSettings.id == DEFAULT_SETTINGS_ID)
            .first()
        )

        if existing:
            refresh_settings_cache(existing)
            print("[SETTINGS] Default settings already exist")
            return

        settings = SystemSettings(
            id=DEFAULT_SETTINGS_ID,
            teacher_name="Default Teacher",
            teacher_email="admin@gmail.com",
            department="Computer Science",
            phone="",
            class_name="AI Classroom",
            class_code="CS-001",
            semester="Spring 2026",
            attention_threshold=70,
            noise_threshold_db=70,
            phone_alert_enabled=True,
            email_notifications=False,
            language="English",
            timezone="Asia/Karachi",
            date_format="YYYY-MM-DD",
            updated_at=datetime.utcnow(),
        )

        db.add(settings)
        db.commit()
        db.refresh(settings)

        refresh_settings_cache(settings)

        print("[SETTINGS] Default settings created")

    except Exception as e:
        db.rollback()
        print(f"[SETTINGS] Failed to seed settings: {e}")

    finally:
        db.close()


def get_settings_from_db():
    db = SessionLocal()

    try:
        settings = (
            db.query(SystemSettings)
            .filter(SystemSettings.id == DEFAULT_SETTINGS_ID)
            .first()
        )

        if not settings:
            seed_default_settings()

            settings = (
                db.query(SystemSettings)
                .filter(SystemSettings.id == DEFAULT_SETTINGS_ID)
                .first()
            )

        if settings:
            refresh_settings_cache(settings)

        return settings

    finally:
        db.close()


def refresh_settings_cache(settings: SystemSettings):
    _settings_cache["noise_threshold_db"] = float(settings.noise_threshold_db or 70)
    _settings_cache["attention_threshold"] = float(settings.attention_threshold or 70)
    _settings_cache["teacher_name"] = settings.teacher_name or "Default Teacher"
    _settings_cache["teacher_email"] = settings.teacher_email or "admin@gmail.com"
    _settings_cache["department"] = settings.department or "Computer Science"


def get_settings_cache():
    return dict(_settings_cache)


def get_noise_threshold_db():
    return float(_settings_cache.get("noise_threshold_db", 70))


def update_settings(payload: dict):
    db = SessionLocal()

    try:
        settings = (
            db.query(SystemSettings)
            .filter(SystemSettings.id == DEFAULT_SETTINGS_ID)
            .first()
        )

        if not settings:
            settings = SystemSettings(id=DEFAULT_SETTINGS_ID)
            db.add(settings)

        allowed_fields = [
            "teacher_name",
            "teacher_email",
            "department",
            "phone",
            "class_name",
            "class_code",
            "semester",
            "attention_threshold",
            "noise_threshold_db",
            "phone_alert_enabled",
            "email_notifications",
            "language",
            "timezone",
            "date_format",
        ]

        for field in allowed_fields:
            if field in payload:
                setattr(settings, field, payload[field])

        settings.updated_at = datetime.utcnow()

        db.commit()
        db.refresh(settings)

        refresh_settings_cache(settings)

        return settings

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()