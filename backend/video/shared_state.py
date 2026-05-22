import numpy as np
from multiprocessing.managers import DictProxy, ValueProxy


def create_shared_state(manager) -> DictProxy:
    """
    Shared dict for attention status
    """
    return manager.dict()


def create_shared_frame() -> dict:
    """
    Shared latest frame for FastAPI video streaming
    (simple dict, overwritten continuously)
    """
    return {
        "frame": None
    }
