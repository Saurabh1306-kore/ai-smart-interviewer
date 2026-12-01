from datetime import datetime, timezone

from sqlalchemy import (
    Column,
    Integer,
    String,
    Float,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint
)

from sqlalchemy.orm import relationship

from backend.database.connection import Base


def utc_now():
    return datetime.now(timezone.utc)


class InterviewSession(Base):

    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True)

    owner_id = Column(String, ForeignKey("accounts.id"), nullable=True, index=True)

    candidate_name = Column(String, nullable=False)

    job_role = Column(String, nullable=False)

    initial_difficulty = Column(String, nullable=False)

    current_difficulty = Column(String, nullable=False)

    topic = Column(String, nullable=True)

    interview_mode = Column(String, default="Text")

    adaptive_enabled = Column(Boolean, default=True)

    duration_minutes = Column(Integer, nullable=True)
    deadline_at = Column(DateTime, nullable=True)

    total_questions = Column(Integer, default=10)

    answered_questions = Column(Integer, default=0)

    average_score = Column(Float, default=0.0)

    status = Column(String, default="In Progress")

    current_question_id = Column(String, nullable=True)
    skipped_questions_json = Column(Text, nullable=True)
    selection_reason = Column(String, nullable=True)

    created_at = Column(DateTime, default=utc_now)

    completed_at = Column(DateTime, nullable=True)

    responses = relationship(
        "InterviewResponse",
        back_populates="session",
        cascade="all, delete-orphan"
    )


class InterviewResponse(Base):

    __tablename__ = "interview_responses"

    __table_args__ = (
        UniqueConstraint(
            "session_id",
            "question_id",
            name="unique_session_question"
        ),
    )

    id = Column(Integer, primary_key=True)

    session_id = Column(
        Integer,
        ForeignKey("interview_sessions.id"),
        nullable=False
    )

    question_id = Column(String, nullable=False)

    question = Column(Text, nullable=False)

    candidate_answer = Column(Text, nullable=False)

    reference_answer = Column(Text, nullable=False)

    difficulty = Column(String, nullable=False)

    topic = Column(String, nullable=False)

    predicted_label = Column(String)

    voting_label = Column(String)

    predicted_score = Column(Float)

    model_confidence = Column(Float)

    semantic_similarity = Column(Float)

    keyword_coverage = Column(Float)

    review_required = Column(Boolean, default=False)

    feedback = Column(Text)

    created_at = Column(DateTime, default=utc_now)

    session = relationship(
        "InterviewSession",
        back_populates="responses"
    )

class Account(Base):
    __tablename__ = "accounts"
    id = Column(String, primary_key=True)
    username = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    name = Column(String, nullable=False)
    target_role = Column(String, default="")
    suspended = Column(Boolean, nullable=False, default=False, server_default="0")

class AccountToken(Base):
    __tablename__ = "account_tokens"
    digest = Column(String, primary_key=True)
    owner_id = Column(String, ForeignKey("accounts.id"), nullable=False, index=True)
    expires = Column(Float, nullable=False)

class AdminAudit(Base):
    __tablename__ = "admin_audit"
    id = Column(Integer, primary_key=True)
    actor_id = Column(String, nullable=False)
    target_id = Column(String, nullable=False)
    action = Column(String, nullable=False)
    created_at = Column(DateTime, default=utc_now)

class GamePrivacy(Base):
    __tablename__ = "game_privacy"
    owner_id = Column(String, ForeignKey("accounts.id"), primary_key=True)
    opt_in = Column(Boolean, nullable=False, default=False)
    alias = Column(String(40), nullable=False, default="")
