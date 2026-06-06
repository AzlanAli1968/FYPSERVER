from sqlalchemy.orm import relationship
from sqlalchemy import Column, Integer, Float, String, ForeignKey

from backend.app.database import Base


class StudentClassStats(Base):
    __tablename__ = "student_class_stats"

    id = Column(Integer, primary_key=True, index=True)

    class_session_id = Column(
        Integer,
        ForeignKey("class_sessions.id"),
        nullable=False
    )

    student_id = Column(
        Integer,
        ForeignKey("students.student_id"),
        nullable=False
    )

    talking_count = Column(Integer, default=0)
    head_turn_count = Column(Integer, default=0)
    standing_count = Column(Integer, default=0)
    hand_raised_count = Column(Integer, default=0)
    present_duration_seconds = Column(Float, default=0)
    attendance_percentage = Column(Float, default=0)
    attendance_status = Column(String, default="absent")
