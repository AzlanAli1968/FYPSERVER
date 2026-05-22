from datetime import datetime
from backend.video.state_reader import read_status
from sqlalchemy.orm import Session
from backend.app.database import SessionLocal
from backend.app.models import StudentClassStats
from backend.app.database import SessionLocal
from backend.app.models.class_session import ClassSession
from backend.app.models.student import Student
from backend.app.models.student_stats import StudentClassStats
from backend.app.services.face_recognition import get_registered_names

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

    # Already running?
    if _active_class_id is not None:
        print("[CLASS] Class already active")
        return

    # Create new class session
    class_session = ClassSession()
    db.add(class_session)
    db.commit()
    db.refresh(class_session)

    _active_class_id = class_session.id
    print(f"[CLASS] Started class session ID={_active_class_id}")

    # =====================================================
    # REGISTER STUDENTS FROM known_faces
    # =====================================================
    student_names = get_registered_names()

    for name in student_names:
        student = (
            db.query(Student)
            .filter(Student.full_name == name)
            .first()
        )

        if not student:
            student = Student(full_name=name)
            db.add(student)
            db.commit()
            db.refresh(student)
            print(f"[DB] Added student: {name}")

        # Create stats row for this class
        stats = StudentClassStats(
            class_session_id=_active_class_id,
            student_id=student.student_id,
        )
        db.add(stats)

    db.commit()
    db.close()


# =========================================================
# STOP CLASS
# =========================================================
def stop_class():
    global _active_class_id

    if _active_class_id is None:
        print("[CLASS] No active class to stop")
        return

    db: Session = SessionLocal()

    session = (
        db.query(ClassSession)
        .filter(ClassSession.id == _active_class_id)
        .first()
    )

    if session:
        session.end_time = datetime.utcnow()
        db.commit()
        print(f"[CLASS] Ended class session ID={_active_class_id}")

    _active_class_id = None
    db.close()


# =========================================================
# HELPERS
# =========================================================
def is_class_active():
    return _active_class_id is not None


def get_active_class_id():
    return _active_class_id



def get_or_create_student_stats(class_id, student_id):
    db = SessionLocal()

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
            standing_count=0,
            hand_raised_count=0,
        )
        db.add(stats)
        db.commit()
        db.refresh(stats)

    db.close()
    return stats


from datetime import datetime

from backend.app.database import SessionLocal
from backend.app.models import (
    ClassSession,
    Student,
    StudentClassStats,
)

_active_class_id = None
_class_active = False


def stop_class():
    global _class_active, _active_class_id

    if not _class_active or _active_class_id is None:
        print("[CLASS] No active class to stop")
        return

    db = SessionLocal()

    # 1️⃣ Read latest in-memory stats
    runtime_state = read_status()

    for name, info in runtime_state.items():
        student = (
            db.query(Student)
            .filter(Student.full_name == name)
            .first()
        )

        if not student:
            continue

        stats = (
            db.query(StudentClassStats)
            .filter(
                StudentClassStats.class_id == _active_class_id,
                StudentClassStats.student_id == student.student_id,
            )
            .first()
        )

        if not stats:
            stats = StudentClassStats(
                class_id=_active_class_id,
                student_id=student.student_id,
            )
            db.add(stats)

        stats.talking_count = info["counts"]["talking"]
        stats.head_turn_count = info["counts"]["head_turn"]
        stats.hand_raised_count = info["counts"]["hand_raised"]

    # 2️⃣ End class session
    session = (
        db.query(ClassSession)
        .filter(ClassSession.id == _active_class_id)
        .first()
    )

    if session:
        session.end_time = datetime.utcnow()

    db.commit()
    db.close()

    print(f"[CLASS] Ended class session ID={_active_class_id}")

    _active_class_id = None
    _class_active = False
