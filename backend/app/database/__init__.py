from sqlalchemy import create_engine, Column, Integer, String, JSON, DateTime
from sqlalchemy.orm import sessionmaker, declarative_base
import os

# 1. Setup paths
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DB_PATH = os.path.join(BASE_DIR, "class_monitor.db")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DB_PATH}"

# 2. Create Engine
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, 
    connect_args={"check_same_thread": False}
)

# 3. Create Session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 4. DEFINE BASE FIRST (Crucial Step)
Base = declarative_base()

# 5. NOW DEFINE THE CLASS USING BASE
class ClassReport(Base):
    __tablename__ = "class_reports"
    
    id = Column(Integer, primary_key=True, index=True)
    class_id = Column(String)
    start_time = Column(DateTime)
    end_time = Column(DateTime)
    student_stats = Column(JSON)