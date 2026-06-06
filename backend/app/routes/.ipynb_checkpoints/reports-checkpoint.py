from datetime import datetime, timedelta
import csv
import io
import os
from urllib.parse import quote

from fastapi import APIRouter, Query, Response
from sqlalchemy.orm import Session

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
)

from backend.app.database import SessionLocal
from backend.app.models.class_session import ClassSession
from backend.app.models.student import Student
from backend.app.models.student_stats import StudentClassStats
from PIL import Image as PILImage
from fastapi.responses import StreamingResponse

try:
    from backend.app.models.student_attendance_event import StudentAttendanceEvent
except Exception:
    StudentAttendanceEvent = None


router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)

APP_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(APP_DIR, "static")
KNOWN_FACES_DIR = os.path.join(STATIC_DIR, "known_faces")


# =========================================================
# IMAGE HELPERS
# Supports:
# static/known_faces/Azlan.jpg
# static/known_faces/Azlan Ali.png
# static/known_faces/Azlan/img.jpg
# static/known_faces/Azlan Ali/image.png
# =========================================================

def normalize_name(value):
    return "".join(
        ch.lower()
        for ch in str(value or "")
        if ch.isalnum()
    )


def get_student_image_relative_path(student_name):
    """
    Finds one image for a student from backend/app/static/known_faces.

    Supports both:
    known_faces/Azlan.jpg
    known_faces/Azlan/img.jpg
    """

    if not os.path.isdir(KNOWN_FACES_DIR):
        print(f"[REPORTS] known_faces folder not found: {KNOWN_FACES_DIR}")
        return None

    normalized_student = normalize_name(student_name)

    allowed_extensions = {".jpg", ".jpeg", ".png", ".webp"}

    possible_matches = []

    for root, dirs, files in os.walk(KNOWN_FACES_DIR):
        for filename in files:
            name, ext = os.path.splitext(filename)

            if ext.lower() not in allowed_extensions:
                continue

            full_path = os.path.join(root, filename)

            relative_path = os.path.relpath(
                full_path,
                KNOWN_FACES_DIR
            )

            relative_path_url = relative_path.replace(os.sep, "/")

            folder_name = os.path.basename(root)

            normalized_file_name = normalize_name(name)
            normalized_folder_name = normalize_name(folder_name)
            normalized_relative_path = normalize_name(relative_path_url)

            # Best match: folder name equals student name
            if normalized_folder_name == normalized_student:
                possible_matches.insert(0, relative_path_url)
                continue

            # Good match: file name equals student name
            if normalized_file_name == normalized_student:
                possible_matches.insert(0, relative_path_url)
                continue

            # Partial match
            if (
                normalized_student in normalized_folder_name
                or normalized_folder_name in normalized_student
                or normalized_student in normalized_file_name
                or normalized_file_name in normalized_student
                or normalized_student in normalized_relative_path
            ):
                possible_matches.append(relative_path_url)

    if possible_matches:
        selected = possible_matches[0]
        print(f"[REPORTS] Image found for {student_name}: {selected}")
        return selected

    print(f"[REPORTS] No image found for student: {student_name}")
    return None


def get_student_image_url(student_name):
    relative_path = get_student_image_relative_path(student_name)

    if not relative_path:
        return None

    # Keep / between folder and file, but encode spaces safely
    safe_path = quote(relative_path, safe="/")

    return f"/api/static/known_faces/{safe_path}"


def get_student_image_path(student_name):
    relative_path = get_student_image_relative_path(student_name)

    if not relative_path:
        return None

    path = os.path.join(
        KNOWN_FACES_DIR,
        *relative_path.split("/")
    )

    if os.path.exists(path):
        return path

    return None

# =========================================================
# BASIC HELPERS
# =========================================================

def get_db():
    return SessionLocal()


def close_db(db):
    try:
        db.close()
    except Exception:
        pass


def safe_float(value, default=0.0):
    try:
        if value is None:
            return default
        return float(value)
    except Exception:
        return default


def safe_int(value, default=0):
    try:
        if value is None:
            return default
        return int(value)
    except Exception:
        return default


def format_datetime(value):
    if not value:
        return None

    try:
        return value.strftime("%Y-%m-%d %H:%M:%S")
    except Exception:
        return str(value)


def format_date(value):
    if not value:
        return None

    try:
        return value.strftime("%Y-%m-%d")
    except Exception:
        return str(value)


def format_duration(seconds):
    seconds = int(seconds or 0)

    if seconds <= 0:
        return "0s"

    hours = seconds // 3600
    minutes = (seconds % 3600) // 60
    secs = seconds % 60

    if hours > 0:
        return f"{hours}h {minutes}m"

    if minutes > 0:
        return f"{minutes}m {secs}s"

    return f"{secs}s"


def get_class_id_from_stats(stats):
    if hasattr(stats, "class_session_id"):
        return stats.class_session_id

    if hasattr(stats, "class_id"):
        return stats.class_id

    return None


def get_stats_class_column():
    if hasattr(StudentClassStats, "class_session_id"):
        return StudentClassStats.class_session_id

    return StudentClassStats.class_id


def get_number_field(obj, possible_names):
    for name in possible_names:
        if hasattr(obj, name):
            return safe_float(getattr(obj, name, 0))

    return 0


def get_phone_usage_seconds(stats):
    return get_number_field(
        stats,
        [
            "phone_usage_count",
            "phone_usage",
            "phone_count",
            "mobile_usage_count",
        ]
    )


def get_talking_seconds(stats):
    return get_number_field(
        stats,
        [
            "talking_count",
            "talking",
        ]
    )


def get_head_turn_seconds(stats):
    return get_number_field(
        stats,
        [
            "head_turn_count",
            "head_turn",
            "distraction_count",
        ]
    )


def get_hand_raised_count(stats):
    return safe_int(
        get_number_field(
            stats,
            [
                "hand_raised_count",
                "hand_raised",
                "hands_count",
            ]
        )
    )


def get_present_duration_seconds(stats):
    return get_number_field(
        stats,
        [
            "present_duration_seconds",
            "present_seconds",
        ]
    )


def get_attendance_percentage(stats):
    return get_number_field(
        stats,
        [
            "attendance_percentage",
            "present_percentage",
        ]
    )


def get_attendance_status(stats):
    if hasattr(stats, "attendance_status"):
        return getattr(stats, "attendance_status", "absent") or "absent"

    percentage = get_attendance_percentage(stats)

    return "present" if percentage >= 70 else "absent"


def get_session_duration_seconds(session):
    total_duration = safe_float(
        getattr(session, "total_duration_seconds", 0)
    )

    if total_duration > 0:
        return total_duration

    if session.start_time and session.end_time:
        return max(
            (session.end_time - session.start_time).total_seconds(),
            0
        )

    return 0


# =========================================================
# DATE FILTERS
# =========================================================

def get_date_filter(
    date_range,
    start_date=None,
    end_date=None
):
    now = datetime.now()

    if date_range == "week":
        return now - timedelta(days=7), now

    if date_range == "month":
        return now - timedelta(days=30), now

    if date_range == "semester":
        return now - timedelta(days=180), now

    if date_range == "year":
        return now - timedelta(days=365), now

    if date_range == "custom":
        start = None
        end = None

        if start_date:
            start = datetime.strptime(start_date, "%Y-%m-%d")

        if end_date:
            end = datetime.strptime(end_date, "%Y-%m-%d")
            end = end + timedelta(days=1)

        return start, end

    return None, None


def apply_session_date_filter(query, start, end):
    if start:
        query = query.filter(ClassSession.start_time >= start)

    if end:
        query = query.filter(ClassSession.start_time <= end)

    return query


def get_sessions_for_range(db, date_range, start_date=None, end_date=None):
    start, end = get_date_filter(date_range, start_date, end_date)

    query = db.query(ClassSession)

    query = apply_session_date_filter(query, start, end)

    return (
        query
        .order_by(ClassSession.start_time.desc())
        .all()
    )


def get_stats_for_sessions(db, session_ids):
    if not session_ids:
        return []

    class_col = get_stats_class_column()

    return (
        db.query(StudentClassStats)
        .filter(class_col.in_(session_ids))
        .all()
    )


def get_students_map(db):
    students = db.query(Student).all()

    return {
        student.student_id: student
        for student in students
    }


# =========================================================
# PERCENTAGE CALCULATION
# =========================================================

def calculate_student_engagement_percent(stats):
    """
    Engagement is based on hand raise.

    For one class:
    - hand_raised_count > 0 means engaged
    - otherwise not engaged
    """

    hand_raised = get_hand_raised_count(stats)

    return 100.0 if hand_raised > 0 else 0.0


def calculate_student_distraction_percent(stats, class_duration):
    """
    Distraction percent is based on:
    - phone usage
    - head turn / distraction
    - talking
    """

    if class_duration <= 0:
        return 0.0

    phone = get_phone_usage_seconds(stats)
    head_turn = get_head_turn_seconds(stats)
    talking = get_talking_seconds(stats)

    distraction_seconds = phone + head_turn + talking

    percentage = (distraction_seconds / class_duration) * 100

    return round(min(100, percentage), 2)


# =========================================================
# REPORT BUILDERS
# =========================================================

def build_summary_report(db, date_range, start_date=None, end_date=None):
    sessions = get_sessions_for_range(db, date_range, start_date, end_date)
    session_ids = [session.id for session in sessions]

    stats_rows = get_stats_for_sessions(db, session_ids)

    total_students = db.query(Student).count()
    total_classes = len(sessions)

    session_duration_map = {
        session.id: get_session_duration_seconds(session)
        for session in sessions
    }

    total_attendance = 0
    attendance_records = 0

    present_records = 0
    absent_records = 0

    total_phone = 0
    total_talking = 0
    total_head_turn = 0
    total_hands = 0

    total_engagement = 0
    total_distraction = 0
    calculation_count = 0

    for stats in stats_rows:
        percentage = get_attendance_percentage(stats)

        total_attendance += percentage
        attendance_records += 1

        status = get_attendance_status(stats)

        if status == "present":
            present_records += 1
        else:
            absent_records += 1

        phone = get_phone_usage_seconds(stats)
        talking = get_talking_seconds(stats)
        head_turn = get_head_turn_seconds(stats)
        hands = get_hand_raised_count(stats)

        total_phone += phone
        total_talking += talking
        total_head_turn += head_turn
        total_hands += hands

        class_id = get_class_id_from_stats(stats)
        class_duration = session_duration_map.get(class_id, 0)

        total_engagement += calculate_student_engagement_percent(stats)
        total_distraction += calculate_student_distraction_percent(
            stats,
            class_duration
        )
        calculation_count += 1

    average_attendance = (
        round(total_attendance / attendance_records, 2)
        if attendance_records > 0
        else 0
    )

    average_engagement = (
        round(total_engagement / calculation_count, 2)
        if calculation_count > 0
        else 0
    )

    average_distraction = (
        round(total_distraction / calculation_count, 2)
        if calculation_count > 0
        else 0
    )

    return {
        "total_students": total_students,
        "total_classes": total_classes,
        "average_attendance": average_attendance,
        "average_engagement": average_engagement,
        "average_distraction": average_distraction,
        "present_records": present_records,
        "absent_records": absent_records,
        "total_phone_seconds": round(total_phone, 2),
        "total_talking_seconds": round(total_talking, 2),
        "total_head_turn_seconds": round(total_head_turn, 2),
        "total_hand_raises": total_hands,
    }


def build_class_reports(db, date_range, start_date=None, end_date=None):
    sessions = get_sessions_for_range(db, date_range, start_date, end_date)

    class_col = get_stats_class_column()

    reports = []

    for session in sessions:
        stats_rows = (
            db.query(StudentClassStats)
            .filter(class_col == session.id)
            .all()
        )

        total_students = len(stats_rows)
        present_count = 0
        absent_count = 0

        total_attendance = 0
        total_engagement = 0
        total_distraction = 0

        total_phone = 0
        total_talking = 0
        total_head_turn = 0
        total_hands = 0

        class_duration = get_session_duration_seconds(session)

        for stats in stats_rows:
            status = get_attendance_status(stats)

            if status == "present":
                present_count += 1
            else:
                absent_count += 1

            total_attendance += get_attendance_percentage(stats)

            total_engagement += calculate_student_engagement_percent(stats)

            total_distraction += calculate_student_distraction_percent(
                stats,
                class_duration
            )

            total_phone += get_phone_usage_seconds(stats)
            total_talking += get_talking_seconds(stats)
            total_head_turn += get_head_turn_seconds(stats)
            total_hands += get_hand_raised_count(stats)

        average_attendance = (
            round(total_attendance / total_students, 2)
            if total_students > 0
            else 0
        )

        engagement_percent = (
            round(total_engagement / total_students, 2)
            if total_students > 0
            else 0
        )

        distraction_percent = (
            round(total_distraction / total_students, 2)
            if total_students > 0
            else 0
        )

        reports.append({
            "class_id": session.id,
            "date": format_date(session.start_time),
            "start_time": format_datetime(session.start_time),
            "end_time": format_datetime(session.end_time),
            "duration_seconds": round(class_duration, 2),
            "total_students": total_students,
            "present_count": present_count,
            "absent_count": absent_count,
            "average_attendance": average_attendance,
            "engagement_percent": engagement_percent,
            "distraction_percent": distraction_percent,
            "phone_usage_seconds": round(total_phone, 2),
            "talking_seconds": round(total_talking, 2),
            "head_turn_seconds": round(total_head_turn, 2),
            "hand_raised_count": total_hands,
        })

    return reports


def build_single_class_report(db, class_id):
    session = (
        db.query(ClassSession)
        .filter(ClassSession.id == class_id)
        .first()
    )

    if not session:
        return None

    class_duration = get_session_duration_seconds(session)

    class_col = get_stats_class_column()

    stats_rows = (
        db.query(StudentClassStats)
        .filter(class_col == class_id)
        .all()
    )

    students_map = get_students_map(db)

    student_reports = []

    for stats in stats_rows:
        student = students_map.get(stats.student_id)

        if not student:
            continue

        in_out = []

        if StudentAttendanceEvent is not None:
            events = (
                db.query(StudentAttendanceEvent)
                .filter(
                    StudentAttendanceEvent.class_session_id == class_id,
                    StudentAttendanceEvent.student_id == student.student_id
                )
                .order_by(StudentAttendanceEvent.in_time.asc())
                .all()
            )

            for event in events:
                in_out.append({
                    "in_time": format_datetime(event.in_time),
                    "out_time": format_datetime(event.out_time),
                    "duration_seconds": safe_float(event.duration_seconds)
                })

        student_reports.append({
            "student_id": student.student_id,
            "name": student.full_name,
            "image_url": f"/api/reports/student-image/{student.student_id}?size=64",
            "attendance_status": get_attendance_status(stats),
            "attendance_percentage": get_attendance_percentage(stats),
            "present_duration_seconds": get_present_duration_seconds(stats),
            "talking_seconds": get_talking_seconds(stats),
            "head_turn_seconds": get_head_turn_seconds(stats),
            "phone_usage_seconds": get_phone_usage_seconds(stats),
            "hand_raised_count": get_hand_raised_count(stats),
            "engagement_percent": calculate_student_engagement_percent(stats),
            "distraction_percent": calculate_student_distraction_percent(
                stats,
                class_duration
            ),
            "in_out": in_out
        })

    return {
        "class_id": session.id,
        "date": format_date(session.start_time),
        "start_time": format_datetime(session.start_time),
        "end_time": format_datetime(session.end_time),
        "duration_seconds": round(class_duration, 2),
        "students": student_reports
    }


def build_student_reports(db, date_range, start_date=None, end_date=None):
    sessions = get_sessions_for_range(db, date_range, start_date, end_date)
    session_ids = [session.id for session in sessions]

    session_duration_map = {
        session.id: get_session_duration_seconds(session)
        for session in sessions
    }

    stats_rows = get_stats_for_sessions(db, session_ids)
    students_map = get_students_map(db)

    grouped = {}

    for stats in stats_rows:
        student = students_map.get(stats.student_id)

        if not student:
            continue

        if student.student_id not in grouped:
            grouped[student.student_id] = {
                "student_id": student.student_id,
                "name": student.full_name,
                "image_url": f"/api/reports/student-image/{student.student_id}?size=64",
                "total_classes": 0,
                "present_classes": 0,
                "absent_classes": 0,
                "attendance_total": 0,
                "total_present_seconds": 0,
                "total_phone_seconds": 0,
                "total_talking_seconds": 0,
                "total_head_turn_seconds": 0,
                "total_hand_raises": 0,
                "classes_with_hand_raise": 0,
                "total_distraction_seconds": 0,
                "total_class_duration_seconds": 0,
            }

        item = grouped[student.student_id]

        item["total_classes"] += 1

        status = get_attendance_status(stats)

        if status == "present":
            item["present_classes"] += 1
        else:
            item["absent_classes"] += 1

        class_id = get_class_id_from_stats(stats)
        class_duration = session_duration_map.get(class_id, 0)

        phone = get_phone_usage_seconds(stats)
        talking = get_talking_seconds(stats)
        head_turn = get_head_turn_seconds(stats)
        hands = get_hand_raised_count(stats)

        item["attendance_total"] += get_attendance_percentage(stats)
        item["total_present_seconds"] += get_present_duration_seconds(stats)
        item["total_phone_seconds"] += phone
        item["total_talking_seconds"] += talking
        item["total_head_turn_seconds"] += head_turn
        item["total_hand_raises"] += hands

        if hands > 0:
            item["classes_with_hand_raise"] += 1

        item["total_distraction_seconds"] += phone + talking + head_turn
        item["total_class_duration_seconds"] += class_duration

    reports = []

    for item in grouped.values():
        total_classes = item["total_classes"]

        average_attendance = (
            round(item["attendance_total"] / total_classes, 2)
            if total_classes > 0
            else 0
        )

        engagement_percent = (
            round(
                (item["classes_with_hand_raise"] / total_classes) * 100,
                2
            )
            if total_classes > 0
            else 0
        )

        distraction_percent = (
            round(
                (
                    item["total_distraction_seconds"]
                    / item["total_class_duration_seconds"]
                ) * 100,
                2
            )
            if item["total_class_duration_seconds"] > 0
            else 0
        )

        reports.append({
            "student_id": item["student_id"],
            "name": item["name"],
            "image_url": item["image_url"],
            "total_classes": total_classes,
            "present_classes": item["present_classes"],
            "absent_classes": item["absent_classes"],
            "average_attendance": average_attendance,
            "engagement_percent": engagement_percent,
            "distraction_percent": min(100, distraction_percent),
            "present_duration_seconds": round(item["total_present_seconds"], 2),
            "phone_usage_seconds": round(item["total_phone_seconds"], 2),
            "talking_seconds": round(item["total_talking_seconds"], 2),
            "head_turn_seconds": round(item["total_head_turn_seconds"], 2),
            "hand_raised_count": item["total_hand_raises"],
            "risk_level": (
                "High"
                if average_attendance < 70 or distraction_percent > 40
                else "Medium"
                if average_attendance < 80 or distraction_percent > 20
                else "Low"
            )
        })

    reports.sort(
        key=lambda x: (
            x["average_attendance"],
            -x["distraction_percent"]
        )
    )

    return reports


def build_phone_usage_reports(db, date_range, start_date=None, end_date=None):
    """
    Important:
    Do NOT skip zero phone usage students.
    Otherwise the tab looks empty when no one used phone.
    """

    sessions = get_sessions_for_range(db, date_range, start_date, end_date)
    session_ids = [session.id for session in sessions]

    stats_rows = get_stats_for_sessions(db, session_ids)
    students_map = get_students_map(db)

    grouped = {}

    for stats in stats_rows:
        student = students_map.get(stats.student_id)

        if not student:
            continue

        if student.student_id not in grouped:
            grouped[student.student_id] = {
                "student_id": student.student_id,
                "name": student.full_name,
                "image_url": f"/api/reports/student-image/{student.student_id}?size=64",
                "phone_usage_seconds": 0,
                "classes_with_phone": 0,
                "total_classes": 0,
                "max_phone_seconds": 0,
            }

        item = grouped[student.student_id]

        phone_seconds = get_phone_usage_seconds(stats)

        item["total_classes"] += 1
        item["phone_usage_seconds"] += phone_seconds

        if phone_seconds > 0:
            item["classes_with_phone"] += 1

        if phone_seconds > item["max_phone_seconds"]:
            item["max_phone_seconds"] = phone_seconds

    reports = list(grouped.values())

    reports.sort(
        key=lambda x: x["phone_usage_seconds"],
        reverse=True
    )

    return reports


# =========================================================
# API ENDPOINTS
# =========================================================

@router.get("/summary")
def get_report_summary(
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        return build_summary_report(db, range, start_date, end_date)

    finally:
        close_db(db)


@router.get("/student-image/{student_id}")
def get_student_thumbnail(student_id: int, size: int = Query(64)):
    db = get_db()

    try:
        student = (
            db.query(Student)
            .filter(Student.student_id == student_id)
            .first()
        )

        if not student:
            return Response(
                content="Student not found",
                status_code=404
            )

        image_path = get_student_image_path(student.full_name)

        if not image_path:
            return Response(
                content="Image not found",
                status_code=404
            )

        # Safety limit
        size = max(32, min(size, 160))

        img = PILImage.open(image_path).convert("RGB")
        img.thumbnail((size, size))

        output = io.BytesIO()
        img.save(output, format="JPEG", quality=75, optimize=True)
        output.seek(0)

        return StreamingResponse(
            output,
            media_type="image/jpeg",
            headers={
                "Cache-Control": "public, max-age=86400"
            }
        )

    finally:
        close_db(db)


@router.get("/classes")
def get_class_reports(
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        return {
            "reports": build_class_reports(db, range, start_date, end_date)
        }

    finally:
        close_db(db)


@router.get("/classes/{class_id}")
def get_single_class_report(class_id: int):
    db = get_db()

    try:
        report = build_single_class_report(db, class_id)

        if not report:
            return {
                "error": "Class report not found"
            }

        return report

    finally:
        close_db(db)


@router.get("/students")
def get_student_reports(
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        return {
            "reports": build_student_reports(db, range, start_date, end_date)
        }

    finally:
        close_db(db)


@router.get("/phone-usage")
def get_phone_usage_reports(
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        return {
            "reports": build_phone_usage_reports(
                db,
                range,
                start_date,
                end_date
            )
        }

    finally:
        close_db(db)


# =========================================================
# CSV EXPORT
# =========================================================

@router.get("/export/csv")
def export_report_csv(
    type: str = Query("classes"),
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        output = io.StringIO()
        writer = csv.writer(output)

        if type == "students":
            rows = build_student_reports(db, range, start_date, end_date)

            writer.writerow([
                "Student",
                "Total Classes",
                "Present Classes",
                "Absent Classes",
                "Attendance %",
                "Engagement %",
                "Distraction %",
                "Phone Usage",
                "Talking",
                "Head Turn",
                "Hand Raises",
                "Risk"
            ])

            for row in rows:
                writer.writerow([
                    row["name"],
                    row["total_classes"],
                    row["present_classes"],
                    row["absent_classes"],
                    row["average_attendance"],
                    row["engagement_percent"],
                    row["distraction_percent"],
                    row["phone_usage_seconds"],
                    row["talking_seconds"],
                    row["head_turn_seconds"],
                    row["hand_raised_count"],
                    row["risk_level"]
                ])

        elif type == "phone":
            rows = build_phone_usage_reports(db, range, start_date, end_date)

            writer.writerow([
                "Student",
                "Total Classes",
                "Classes With Phone",
                "Total Phone Usage",
                "Max Phone Usage"
            ])

            for row in rows:
                writer.writerow([
                    row["name"],
                    row["total_classes"],
                    row["classes_with_phone"],
                    row["phone_usage_seconds"],
                    row["max_phone_seconds"]
                ])

        else:
            rows = build_class_reports(db, range, start_date, end_date)

            writer.writerow([
                "Class ID",
                "Date",
                "Start Time",
                "End Time",
                "Duration",
                "Students",
                "Present",
                "Absent",
                "Attendance %",
                "Engagement %",
                "Distraction %",
                "Phone Usage",
                "Talking",
                "Head Turn",
                "Hand Raises"
            ])

            for row in rows:
                writer.writerow([
                    row["class_id"],
                    row["date"],
                    row["start_time"],
                    row["end_time"],
                    row["duration_seconds"],
                    row["total_students"],
                    row["present_count"],
                    row["absent_count"],
                    row["average_attendance"],
                    row["engagement_percent"],
                    row["distraction_percent"],
                    row["phone_usage_seconds"],
                    row["talking_seconds"],
                    row["head_turn_seconds"],
                    row["hand_raised_count"]
                ])

        csv_data = output.getvalue()

        filename = f"{type}_report_{range}.csv"

        return Response(
            content=csv_data,
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename={filename}"
            }
        )

    finally:
        close_db(db)


# =========================================================
# PDF HELPERS
# =========================================================

def make_pdf_response(filename, story, page_size=landscape(A4)):
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=page_size,
        rightMargin=24,
        leftMargin=24,
        topMargin=24,
        bottomMargin=24
    )

    doc.build(story)

    pdf = buffer.getvalue()
    buffer.close()

    return Response(
        content=pdf,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


def get_pdf_styles():
    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ReportTitle",
            parent=styles["Title"],
            fontSize=22,
            leading=26,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#111827"),
            spaceAfter=10,
        )
    )

    styles.add(
        ParagraphStyle(
            name="ReportSubTitle",
            parent=styles["Normal"],
            fontSize=10,
            leading=14,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#6B7280"),
            spaceAfter=16,
        )
    )

    styles.add(
        ParagraphStyle(
            name="SmallText",
            parent=styles["Normal"],
            fontSize=8,
            leading=10,
            alignment=TA_LEFT,
        )
    )

    return styles


def style_table(table):
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#111827")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 8),
            ("FONTSIZE", (0, 1), (-1, -1), 7),
            ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E5E7EB")),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F9FAFB")]),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (1, 1), (-1, -1), "CENTER"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ])
    )

    return table


def build_pdf_header(title, subtitle):
    styles = get_pdf_styles()

    story = [
        Paragraph(title, styles["ReportTitle"]),
        Paragraph(subtitle, styles["ReportSubTitle"]),
        Spacer(1, 0.15 * inch)
    ]

    return story


def get_student_image_cell(student_name):
    path = get_student_image_path(student_name)

    if not path:
        return "No Image"

    try:
        img = Image(path, width=0.45 * inch, height=0.45 * inch)
        return img
    except Exception:
        return "No Image"


# =========================================================
# PDF EXPORT ENDPOINTS
# =========================================================

@router.get("/export/pdf")
def export_report_pdf(
    type: str = Query("classes"),
    range: str = Query("month"),
    start_date: str | None = Query(None),
    end_date: str | None = Query(None)
):
    db = get_db()

    try:
        title_map = {
            "classes": "Class Reports",
            "students": "Student Reports",
            "phone": "Phone Usage Reports"
        }

        title = title_map.get(type, "Class Reports")
        subtitle = f"AI Class Monitor - Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"

        story = build_pdf_header(title, subtitle)

        if type == "students":
            rows = build_student_reports(db, range, start_date, end_date)

            data = [[
                "Image",
                "Student",
                "Classes",
                "Attendance",
                "Engagement",
                "Distraction",
                "Phone",
                "Talk",
                "Hands",
                "Risk"
            ]]

            for row in rows:
                data.append([
                    get_student_image_cell(row["name"]),
                    row["name"],
                    f'{row["present_classes"]}/{row["total_classes"]}',
                    f'{row["average_attendance"]}%',
                    f'{row["engagement_percent"]}%',
                    f'{row["distraction_percent"]}%',
                    format_duration(row["phone_usage_seconds"]),
                    format_duration(row["talking_seconds"]),
                    row["hand_raised_count"],
                    row["risk_level"]
                ])

            table = Table(
                data,
                repeatRows=1,
                colWidths=[
                    0.6 * inch,
                    1.4 * inch,
                    0.75 * inch,
                    0.85 * inch,
                    0.85 * inch,
                    0.85 * inch,
                    0.75 * inch,
                    0.75 * inch,
                    0.55 * inch,
                    0.65 * inch,
                ]
            )

            story.append(style_table(table))

            return make_pdf_response(
                f"student_reports_{range}.pdf",
                story
            )

        if type == "phone":
            rows = build_phone_usage_reports(db, range, start_date, end_date)

            data = [[
                "Rank",
                "Image",
                "Student",
                "Classes",
                "Classes With Phone",
                "Total Phone",
                "Max Phone",
                "Status"
            ]]

            for index, row in enumerate(rows):
                total_phone = row["phone_usage_seconds"]

                status = (
                    "High Usage"
                    if total_phone >= 300
                    else "Medium Usage"
                    if total_phone >= 120
                    else "Low Usage"
                )

                data.append([
                    index + 1,
                    get_student_image_cell(row["name"]),
                    row["name"],
                    row["total_classes"],
                    row["classes_with_phone"],
                    format_duration(row["phone_usage_seconds"]),
                    format_duration(row["max_phone_seconds"]),
                    status
                ])

            table = Table(
                data,
                repeatRows=1,
                colWidths=[
                    0.45 * inch,
                    0.6 * inch,
                    1.6 * inch,
                    0.75 * inch,
                    1.1 * inch,
                    1.0 * inch,
                    1.0 * inch,
                    1.0 * inch,
                ]
            )

            story.append(style_table(table))

            return make_pdf_response(
                f"phone_usage_reports_{range}.pdf",
                story
            )

        rows = build_class_reports(db, range, start_date, end_date)

        data = [[
            "Class",
            "Date",
            "Duration",
            "Students",
            "Present",
            "Attendance",
            "Engagement",
            "Distraction",
            "Phone",
            "Talk",
            "Head",
            "Hands"
        ]]

        for row in rows:
            data.append([
                f'Class #{row["class_id"]}',
                row["date"] or "-",
                format_duration(row["duration_seconds"]),
                row["total_students"],
                f'{row["present_count"]}/{row["total_students"]}',
                f'{row["average_attendance"]}%',
                f'{row["engagement_percent"]}%',
                f'{row["distraction_percent"]}%',
                format_duration(row["phone_usage_seconds"]),
                format_duration(row["talking_seconds"]),
                format_duration(row["head_turn_seconds"]),
                row["hand_raised_count"]
            ])

        table = Table(
            data,
            repeatRows=1,
            colWidths=[
                0.75 * inch,
                0.85 * inch,
                0.85 * inch,
                0.65 * inch,
                0.75 * inch,
                0.85 * inch,
                0.85 * inch,
                0.85 * inch,
                0.75 * inch,
                0.75 * inch,
                0.75 * inch,
                0.55 * inch,
            ]
        )

        story.append(style_table(table))

        return make_pdf_response(
            f"class_reports_{range}.pdf",
            story
        )

    finally:
        close_db(db)


@router.get("/classes/{class_id}/pdf")
def export_single_class_pdf(class_id: int):
    db = get_db()

    try:
        report = build_single_class_report(db, class_id)

        if not report:
            return Response(
                content="Class report not found",
                status_code=404
            )

        story = build_pdf_header(
            f"Class #{class_id} Detailed Report",
            f"Start: {report['start_time']} | Duration: {format_duration(report['duration_seconds'])}"
        )

        data = [[
            "Image",
            "Student",
            "Attendance",
            "Present Time",
            "Engagement",
            "Distraction",
            "Phone",
            "Talk",
            "Head",
            "Hands"
        ]]

        for student in report["students"]:
            data.append([
                get_student_image_cell(student["name"]),
                student["name"],
                f'{student["attendance_percentage"]}% {student["attendance_status"]}',
                format_duration(student["present_duration_seconds"]),
                f'{student["engagement_percent"]}%',
                f'{student["distraction_percent"]}%',
                format_duration(student["phone_usage_seconds"]),
                format_duration(student["talking_seconds"]),
                format_duration(student["head_turn_seconds"]),
                student["hand_raised_count"]
            ])

        table = Table(
            data,
            repeatRows=1,
            colWidths=[
                0.6 * inch,
                1.4 * inch,
                1.05 * inch,
                0.95 * inch,
                0.85 * inch,
                0.85 * inch,
                0.75 * inch,
                0.75 * inch,
                0.75 * inch,
                0.55 * inch,
            ]
        )

        story.append(style_table(table))

        return make_pdf_response(
            f"class_{class_id}_detailed_report.pdf",
            story
        )

    finally:
        close_db(db)