from datetime import datetime

from sqlalchemy.orm import Session

from backend.app.database import SessionLocal
from backend.app.models.class_session import ClassSession
from backend.app.models.student import Student
from backend.app.models.student_stats import StudentClassStats
from backend.app.services.face_recognition import get_registered_names
from backend.app.services.attendance_tracker import start_attendance_session


# =========================================================
# GLOBAL CLASS STATE
# =========================================================

_active_class_id = None


# =========================================================
# START CLASS
# =========================================================

def start_class():
    global _active_class_id

    db: Session = SessionLocal()

    try:
        # Already running?
        if _active_class_id is not None:
            print("[CLASS] Class already active")

            return {
                "class_session_id": _active_class_id,
                "start_time": None,
                "already_active": True
            }

        # Create new class session
        start_time = datetime.now()

        class_session = ClassSession(
            start_time=start_time
        )

        db.add(class_session)
        db.commit()
        db.refresh(class_session)

        _active_class_id = class_session.id

        print(f"[CLASS] Started class session ID={_active_class_id}")

        # =====================================================
        # REGISTER STUDENTS FROM known_faces
        # =====================================================

        student_names = get_registered_names()

        attendance_students = []

        for name in student_names:
            student = (
                db.query(Student)
                .filter(Student.full_name == name)
                .first()
            )

            if not student:
                student = Student(
                    full_name=name
                )

                db.add(student)
                db.commit()
                db.refresh(student)

                print(f"[DB] Added student: {name}")

            # Avoid duplicate stats row
            existing_stats = (
                db.query(StudentClassStats)
                .filter(
                    StudentClassStats.class_session_id == _active_class_id,
                    StudentClassStats.student_id == student.student_id
                )
                .first()
            )

            if not existing_stats:
                stats = StudentClassStats(
                    class_session_id=_active_class_id,
                    student_id=student.student_id,
                    talking_count=0,
                    head_turn_count=0,
                    hand_raised_count=0,
                )

                db.add(stats)

            attendance_students.append({
                "name": student.full_name,
                "student_id": student.student_id
            })

        db.commit()

        # Start runtime IN/OUT attendance tracker
        start_attendance_session(
            class_session_id=_active_class_id,
            students=attendance_students,
            start_time=start_time
        )

        return {
            "class_session_id": _active_class_id,
            "start_time": start_time,
            "already_active": False
        }

    finally:
        db.close()


# =========================================================
# STOP CLASS
# =========================================================

def stop_class(end_time=None, total_duration_seconds=None):
    global _active_class_id

    if _active_class_id is None:
        print("[CLASS] No active class to stop")
        return None

    db: Session = SessionLocal()

    try:
        end_time = end_time or datetime.now()

        session = (
            db.query(ClassSession)
            .filter(ClassSession.id == _active_class_id)
            .first()
        )

        if session:
            session.end_time = end_time

            if total_duration_seconds is None:
                start_time = session.start_time or end_time

                total_duration_seconds = max(
                    (end_time - start_time).total_seconds(),
                    0
                )

            session.total_duration_seconds = total_duration_seconds

            db.commit()

            print(
                f"[CLASS] Ended class session ID={_active_class_id} "
                f"Duration={int(total_duration_seconds)}s"
            )

        stopped_id = _active_class_id
        _active_class_id = None

        return {
            "class_session_id": stopped_id,
            "end_time": end_time,
            "total_duration_seconds": total_duration_seconds
        }

    finally:
        db.close()


# =========================================================
# HELPERS
# =========================================================

def is_class_active():
    return _active_class_id is not None


def get_active_class_id():
    return _active_class_id


def get_or_create_student_stats(class_id, student_id):
    db: Session = SessionLocal()

    try:
        stats = (
            db.query(StudentClassStats)
            .filter(
                StudentClassStats.class_session_id == class_id,
                StudentClassStats.student_id == student_id
            )
            .first()
        )

        if not stats:
            stats = StudentClassStats(
                class_session_id=class_id,
                student_id=student_id,
                talking_count=0,
                head_turn_count=0,
                hand_raised_count=0,
            )

            db.add(stats)
            db.commit()
            db.refresh(stats)

        return stats

    finally:
        db.close()