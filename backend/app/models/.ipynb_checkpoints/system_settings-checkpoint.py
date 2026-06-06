from datetime import datetime

from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime

from backend.app.database import Base


class SystemSettings(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)

    teacher_name = Column(String, default="Default Teacher")
    teacher_email = Column(String, default="admin@gmail.com")
    department = Column(String, default="Computer Science")
    phone = Column(String, nullable=True)

    class_name = Column(String, default="AI Classroom")
    class_code = Column(String, default="CS-001")
    semester = Column(String, default="Spring 2026")

    attention_threshold = Column(Float, default=70)
    noise_threshold_db = Column(Float, default=70)

    phone_alert_enabled = Column(Boolean, default=True)
    email_notifications = Column(Boolean, default=False)

    language = Column(String, default="English")
    timezone = Column(String, default="Asia/Karachi")
    date_format = Column(String, default="YYYY-MM-DD")

    updated_at = Column(DateTime, default=datetime.utcnow)