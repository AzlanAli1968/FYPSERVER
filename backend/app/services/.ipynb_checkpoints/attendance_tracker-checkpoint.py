from datetime import datetime
from threading import RLock


ATTENDANCE_THRESHOLD_PERCENT = 70.0

_lock = RLock()

_attendance_state = {
    "active": False,
    "class_session_id": None,
    "start_time": None,
    "students": {}
}


def _to_datetime(value):
    if value is None:
        return datetime.now()

    if isinstance(value, datetime):
        return value

    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value)

    return datetime.now()


def start_attendance_session(class_session_id, students, start_time=None):
    """
    students must be a list of:
    {
        "name": "Ali",
        "student_id": 1
    }
    """
    global _attendance_state

    with _lock:
        _attendance_state = {
            "active": True,
            "class_session_id": class_session_id,
            "start_time": _to_datetime(start_time),
            "students": {}
        }

        for student in students:
            _attendance_state["students"][student["name"]] = {
                "student_id": student["student_id"],
                "is_inside": False,
                "current_in_time": None,
                "intervals": []
            }

        print(f"[ATTENDANCE] Started tracker for class ID={class_session_id}")


def update_student_presence(name, is_present, timestamp=None):
    """
    Called by AI process whenever a student becomes visible or away.
    This function only records changes:
    - absent -> present = open IN time
    - present -> absent = close OUT time
    """
    now = _to_datetime(timestamp)

    with _lock:
        if not _attendance_state["active"]:
            return

        student_state = _attendance_state["students"].get(name)

        if student_state is None:
            return

        was_inside = student_state["is_inside"]

        # Student enters camera
        if is_present and not was_inside:
            student_state["is_inside"] = True
            student_state["current_in_time"] = now
            print(f"[ATTENDANCE] IN  | {name} | {now}")

        # Student leaves camera
        elif not is_present and was_inside:
            in_time = student_state["current_in_time"]
            out_time = now

            if in_time is not None and out_time > in_time:
                duration = (out_time - in_time).total_seconds()

                student_state["intervals"].append({
                    "in_time": in_time,
                    "out_time": out_time,
                    "duration_seconds": duration
                })

                print(f"[ATTENDANCE] OUT | {name} | {out_time} | {int(duration)}s")

            student_state["is_inside"] = False
            student_state["current_in_time"] = None


def finalize_attendance_session(end_time=None):
    """
    Called when class ends.
    Closes any student still inside camera and calculates final attendance.
    """
    end_time = _to_datetime(end_time)

    with _lock:
        if not _attendance_state["active"]:
            return []

        start_time = _attendance_state["start_time"] or end_time
        total_class_seconds = max((end_time - start_time).total_seconds(), 1)

        results = []

        for name, student_state in _attendance_state["students"].items():
            # Close open interval if student is still inside camera at class end
            if student_state["is_inside"] and student_state["current_in_time"] is not None:
                in_time = student_state["current_in_time"]
                out_time = end_time

                if out_time > in_time:
                    duration = (out_time - in_time).total_seconds()

                    student_state["intervals"].append({
                        "in_time": in_time,
                        "out_time": out_time,
                        "duration_seconds": duration
                    })

            student_state["is_inside"] = False
            student_state["current_in_time"] = None

            present_seconds = sum(
                interval["duration_seconds"]
                for interval in student_state["intervals"]
            )

            percentage = round((present_seconds / total_class_seconds) * 100, 2)

            attendance_status = (
                "present"
                if percentage >= ATTENDANCE_THRESHOLD_PERCENT
                else "absent"
            )

            results.append({
                "name": name,
                "student_id": student_state["student_id"],
                "intervals": student_state["intervals"],
                "present_duration_seconds": round(present_seconds, 2),
                "attendance_percentage": percentage,
                "attendance_status": attendance_status,
                "total_class_seconds": round(total_class_seconds, 2)
            })

        return results


def reset_attendance_session():
    global _attendance_state

    with _lock:
        _attendance_state = {
            "active": False,
            "class_session_id": None,
            "start_time": None,
            "students": {}
        }

        print("[ATTENDANCE] Tracker reset")