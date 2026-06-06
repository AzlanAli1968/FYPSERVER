from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey

from backend.app.database import Base


class StudentAttendanceEvent(Base):
    __tablename__ = "student_attendance_events"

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

    in_time = Column(DateTime, nullable=False)
    out_time = Column(DateTime, nullable=False)

    duration_seconds = Column(Float, default=0)