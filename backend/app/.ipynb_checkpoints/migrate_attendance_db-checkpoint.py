from sqlalchemy import text

from backend.app.database import engine, Base

# Important: import models so SQLAlchemy knows all tables
from backend.app.models.class_session import ClassSession
from backend.app.models.student import Student
from backend.app.models.student_stats import StudentClassStats
from backend.app.models.student_attendance_event import StudentAttendanceEvent


def column_exists(conn, table_name, column_name):
    result = conn.execute(text(f"PRAGMA table_info({table_name})"))
    columns = [row[1] for row in result.fetchall()]
    return column_name in columns


def add_column_if_missing(conn, table_name, column_name, column_sql):
    if not column_exists(conn, table_name, column_name):
        print(f"[MIGRATION] Adding {column_name} to {table_name}")
        conn.execute(text(
            f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_sql}"
        ))
    else:
        print(f"[MIGRATION] {table_name}.{column_name} already exists")


def run_migration():
    Base.metadata.create_all(bind=engine)

    with engine.begin() as conn:
        add_column_if_missing(
            conn,
            "class_sessions",
            "total_duration_seconds",
            "FLOAT DEFAULT 0"
        )

        add_column_if_missing(
            conn,
            "student_class_stats",
            "phone_usage_count",
            "FLOAT DEFAULT 0"
        )

        add_column_if_missing(
            conn,
            "student_class_stats",
            "present_duration_seconds",
            "FLOAT DEFAULT 0"
        )

        add_column_if_missing(
            conn,
            "student_class_stats",
            "attendance_percentage",
            "FLOAT DEFAULT 0"
        )

        add_column_if_missing(
            conn,
            "student_class_stats",
            "attendance_status",
            "VARCHAR DEFAULT 'absent'"
        )

    print("[MIGRATION] Attendance migration completed")


if __name__ == "__main__":
    run_migration()