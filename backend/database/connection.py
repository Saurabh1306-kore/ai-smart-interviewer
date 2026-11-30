from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from backend.config import DATABASE_URL


engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False
)


class Base(DeclarativeBase):
    pass


def get_db():

    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()


def init_db():

    from backend.database import models

    Base.metadata.create_all(bind=engine)
    with engine.begin() as conn:
        columns = {c["name"] for c in inspect(conn).get_columns("interview_sessions")}
        if "duration_minutes" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN duration_minutes INTEGER"))
        if "deadline_at" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN deadline_at DATETIME"))

        if "skipped_questions_json" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN skipped_questions_json TEXT"))
        if "selection_reason" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN selection_reason VARCHAR"))

    print("DATABASE INITIALIZED SUCCESSFULLY")
