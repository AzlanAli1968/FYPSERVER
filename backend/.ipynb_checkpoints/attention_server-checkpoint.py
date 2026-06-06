from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import cv2
import numpy as np
from app.services.attention_service import compute_attention_level

app = FastAPI(title="Attention Server")

# -----------------------------
# CORS for frontend
# -----------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],               # change to your frontend URL in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# POST /attention
# -----------------------------
@app.post("/attention")
async def check_attention(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    status = compute_attention_level(img)
    return {"attention": status}

# -----------------------------
# ROOT
# -----------------------------
@app.get("/")
def read_root():
    return {"message": "Attention Server Running on AWS EC2"}
