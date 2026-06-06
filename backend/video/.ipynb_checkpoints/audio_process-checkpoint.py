import os
import time
import subprocess

import numpy as np
from backend.app.services.settings_service import get_noise_threshold_db


# =========================================================
# CONFIGURATION
# =========================================================

# Frontend meter alert threshold
NOISE_THRESHOLD_DB = int(os.getenv("NOISE_THRESHOLD_DB", "70"))

# Wait this many seconds before triggering another warning
ALERT_COOLDOWN = int(os.getenv("NOISE_ALERT_COOLDOWN", "15"))

# RTSP audio source
# You can override this from environment:
# AUDIO_STREAM_URL=rtsp://mediamtx:8554/main
DEFAULT_AUDIO_STREAM_URL = os.getenv(
    "AUDIO_STREAM_URL",
    "rtsp://127.0.0.1:8554/main"
)

# Audio conversion settings
AUDIO_SAMPLE_RATE = 16000
AUDIO_CHANNELS = 1
AUDIO_CHUNK_SECONDS = 0.5

# 16-bit PCM = 2 bytes per sample
AUDIO_CHUNK_SIZE = int(
    AUDIO_SAMPLE_RATE * AUDIO_CHANNELS * AUDIO_CHUNK_SECONDS * 2
)


# =========================================================
# SHARED STATE
# This is imported in main.py and returned in /status
# =========================================================

noise_state = {
    "current_db": 0,
    "is_alert": False,
    "last_alert_time": 0,
    "source": "rtsp",
    "error": None,
    "threshold_db": 70,
}


# =========================================================
# HELPER: DB CALCULATION
# =========================================================

def calculate_display_db(audio_bytes):
    """
    Converts raw RTSP audio bytes into a simple frontend-friendly
    0 to 100 dB-like meter value.

    FFmpeg gives signed 16-bit PCM audio.
    """

    if not audio_bytes:
        return 0

    audio_np = np.frombuffer(audio_bytes, dtype=np.int16)

    if audio_np.size == 0:
        return 0

    audio_float = audio_np.astype(np.float32) / 32768.0

    rms = np.sqrt(np.mean(audio_float ** 2))

    if rms <= 0:
        return 0

    # Real digital audio dBFS is negative.
    # Example: -40 dBFS, -20 dBFS, etc.
    dbfs = 20 * np.log10(rms)

    # Convert negative dBFS into frontend 0-100 style value
    display_db = int(dbfs + 100)

    if display_db < 0:
        display_db = 0

    if display_db > 100:
        display_db = 100

    return display_db


# =========================================================
# HELPER: FFMPEG COMMAND
# =========================================================

def build_ffmpeg_command(rtsp_url):
    return [
        "ffmpeg",

        "-nostdin",
        "-loglevel", "error",

        # RTSP stability
        "-rtsp_transport", "tcp",

        # Reduce buffering delay
        "-fflags", "nobuffer",
        "-flags", "low_delay",

        # Input stream
        "-i", rtsp_url,

        # Disable video, only audio
        "-vn",

        # Convert audio to mono 16-bit PCM
        "-ac", str(AUDIO_CHANNELS),
        "-ar", str(AUDIO_SAMPLE_RATE),
        "-f", "s16le",

        # Output raw audio to stdout
        "pipe:1",
    ]


# =========================================================
# MAIN AUDIO PROCESS
# =========================================================

def audio_process(rtsp_url=None):
    """
    Reads classroom audio from RTSP stream instead of local microphone.

    Old logic:
        local microphone -> sounddevice

    New logic:
        MediaMTX RTSP audio -> ffmpeg -> noise_state -> frontend
    """

    rtsp_url = rtsp_url or DEFAULT_AUDIO_STREAM_URL

    print(f"[AUDIO] Started RTSP audio listener")
    print(f"[AUDIO] Source: {rtsp_url}")

    while True:
        process = None

        try:
            noise_state["error"] = None
            noise_state["source"] = "rtsp"

            command = build_ffmpeg_command(rtsp_url)

            process = subprocess.Popen(
                command,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                bufsize=0
            )

            print("[AUDIO] FFmpeg process started")

            while True:
                if process.poll() is not None:
                    stderr_output = ""

                    try:
                        stderr_output = process.stderr.read().decode(
                            "utf-8",
                            errors="ignore"
                        )
                    except Exception:
                        pass

                    raise RuntimeError(
                        f"FFmpeg stopped. {stderr_output}"
                    )

                audio_bytes = process.stdout.read(AUDIO_CHUNK_SIZE)

                if not audio_bytes:
                    raise RuntimeError(
                        "No audio received from RTSP stream"
                    )

                current_db = calculate_display_db(audio_bytes)

                noise_state["current_db"] = current_db

                now = time.time()

                # Trigger alert
                current_threshold = get_noise_threshold_db()
                noise_state["threshold_db"] = current_threshold
                
                if (
                    current_db >= current_threshold
                    and (now - noise_state["last_alert_time"]) >= ALERT_COOLDOWN
                ):
                    noise_state["is_alert"] = True
                    noise_state["last_alert_time"] = now

                    print(
                        f"[AUDIO] Noise alert triggered: {current_db} dB"
                    )

                # Auto hide alert after 4 seconds
                if (
                    noise_state["is_alert"]
                    and (now - noise_state["last_alert_time"]) > 4
                ):
                    noise_state["is_alert"] = False

        except Exception as e:
            noise_state["current_db"] = 0
            noise_state["is_alert"] = False
            noise_state["error"] = str(e)

            print(f"[AUDIO] Error: {e}")
            print("[AUDIO] Restarting in 3 seconds...")

            time.sleep(3)

        finally:
            if process is not None:
                try:
                    process.kill()
                except Exception:
                    pass