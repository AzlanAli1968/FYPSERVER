from multiprocessing import Queue

def create_frame_queue(max_size=5):
    """
    Shared frame queue between:
    - video_process (producer)
    - ai_process (consumer)
    - fastapi video stream (consumer)
    """
    return Queue(maxsize=max_size)
