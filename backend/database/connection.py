from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker, DeclarativeBase

from backend.config import DATABASE_URL


is_sqlite = DATABASE_URL.startswith("sqlite:")
engine = create_engine(DATABASE_URL, **(
    {"connect_args": {"check_same_thread": False}} if is_sqlite else
    {"pool_pre_ping": True, "pool_size": 2, "max_overflow": 1,
     "pool_timeout": 15, "pool_recycle": 300,
     "connect_args": {"connect_timeout": 10}}
))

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
    if not is_sqlite:
        # Fresh PostgreSQL schema only; do not silently migrate older schemas.
        with engine.connect() as conn:
            inspector = inspect(conn)
            for table in Base.metadata.sorted_tables:
                actual = {col["name"] for col in inspector.get_columns(table.name)}
                if not set(table.columns.keys()).issubset(actual):
                    raise RuntimeError("Database schema upgrade required")
        return
    with engine.begin() as conn:
        if "suspended" not in {c["name"] for c in inspect(conn).get_columns("accounts")}:
            conn.execute(text("ALTER TABLE accounts ADD COLUMN suspended BOOLEAN NOT NULL DEFAULT 0"))
        columns = {c["name"] for c in inspect(conn).get_columns("interview_sessions")}
        if "owner_id" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN owner_id VARCHAR REFERENCES accounts(id)"))
        conn.execute(text("CREATE INDEX IF NOT EXISTS ix_interview_sessions_owner_id ON interview_sessions(owner_id)"))
        if "duration_minutes" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN duration_minutes INTEGER"))
        if "deadline_at" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN deadline_at DATETIME"))

        if "skipped_questions_json" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN skipped_questions_json TEXT"))
        if "selection_reason" not in columns:
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN selection_reason VARCHAR"))

    print("DATABASE INITIALIZED SUCCESSFULLY")
