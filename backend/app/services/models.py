from ultralytics import YOLO
import torch

torch.set_grad_enabled(False)

person_model = YOLO("backend/app/models/yolov8n.pt")         # body + tracking
pose_model   = YOLO("backend/app/models/yolov8n-pose.pt")    # body posture
face_model   = YOLO("backend/app/models/yolov8l-face-lindevs.pt")
