import sounddevice as sd
import numpy as np
import time

# --- CONFIGURATION ---
NOISE_THRESHOLD_DB = 70  # Adjust this depending on your microphone sensitivity
ALERT_COOLDOWN = 15      # Wait 15 seconds before yelling at them again

noise_state = {
    "current_db": 0,
    "is_alert": False,
    "last_alert_time": 0
}

def audio_callback(indata, frames, time_info, status):
    # Calculate RMS (Root Mean Square) of the audio chunk
    rms = np.sqrt(np.mean(indata**2))
    
    # Convert RMS to a Decibel-like scale (offset by 120 for positive numbers)
    if rms > 0:
        db = 20 * np.log10(rms) + 120 
    else:
        db = 0
        
    noise_state["current_db"] = int(db)
    
    now = time.time()
    # Trigger alert if too loud and cooldown has passed
    if db > NOISE_THRESHOLD_DB and (now - noise_state["last_alert_time"]) > ALERT_COOLDOWN:
        noise_state["is_alert"] = True
        noise_state["last_alert_time"] = now

def audio_process():
    print("[AUDIO] Started microphone listener")
    try:
        # Listen to default computer microphone
        with sd.InputStream(callback=audio_callback, channels=1, samplerate=44100):
            while True:
                time.sleep(0.5)
                # Auto-reset the alert flag after 4 seconds so the UI hides the popup
                if noise_state["is_alert"] and (time.time() - noise_state["last_alert_time"] > 4):
                    noise_state["is_alert"] = False
                    
    except Exception as e:
        print(f"[AUDIO] Critical Error: {e}")