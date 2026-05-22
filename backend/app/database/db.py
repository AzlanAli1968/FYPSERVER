from sqlalchemy import create_engine, Column, Integer, String, JSON, DateTime
from sqlalchemy.orm import sessionmaker, declarative_base
import os
from datetime import datetime

BASE_DIR = os.path.dirname(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
)

DB_PATH = os.path.join(BASE_DIR, "class_monitor.db")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()

# --- NEW TABLE FOR REPORTS ---
class ClassReport(Base):
    __tablename__ = "class_reports"
    
    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(String)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    student_stats = Column(JSON) # Stores list of {name, talking, phone, etc.}