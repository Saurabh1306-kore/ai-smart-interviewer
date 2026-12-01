from pydantic import BaseModel, Field


class AnswerEvaluationRequest(BaseModel):

    question_id: str = Field(
        min_length=1, max_length=100,
        examples=["Q0001"]
    )

    candidate_answer: str = Field(
        min_length=1,
        max_length=10000,
        examples=[
            "Python is a high-level "
            "programming language."
        ]
    )
from typing import Literal
from pydantic import field_validator


class StartInterviewRequest(BaseModel):

    candidate_name: str = Field(
        min_length=1,
        max_length=100
    )

    job_role: str = Field(min_length=1, max_length=100)

    difficulty: Literal[
        "Beginner",
        "Intermediate",
        "Advanced"
    ] = "Beginner"

    topic: str | None = Field(default=None, max_length=200)

    interview_mode: Literal[
        "Text",
        "Voice",
        "Voice + Camera"
    ] = "Text"

    total_questions: int = Field(
        default=10,
        ge=1,
        le=50
    )

    duration_minutes: int | None = Field(default=None, ge=1, le=60)

    adaptive_enabled: bool = True

    @field_validator("candidate_name")
    @classmethod
    def validate_name(cls, value):

        if not value.strip():
            raise ValueError("Name cannot be empty.")

        return value.strip()


class SubmitAnswerRequest(BaseModel):

    question_id: str = Field(min_length=1, max_length=100)

    candidate_answer: str = Field(
        min_length=1,
        max_length=10000
    )

    @field_validator("candidate_answer")
    @classmethod
    def validate_answer(cls, value):

        if not value.strip():
            raise ValueError("Answer cannot be empty.")

        return value.strip()
