from sqlalchemy import Column, Integer, DateTime, Float
from datetime import datetime

from backend.app.database import Base


class ClassSession(Base):
    __tablename__ = "class_sessions"

    id = Column(Integer, primary_key=True, index=True)

    start_time = Column(DateTime, default=datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    total_duration_seconds = Column(Float, default=0)
