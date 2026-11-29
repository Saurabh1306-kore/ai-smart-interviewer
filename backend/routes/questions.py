from fastapi import APIRouter, Query

from backend.services.question_service import (
    get_question_service
)

router = APIRouter(
    prefix="/api/questions",
    tags=["Questions"]
)


@router.get("/roles")
def get_roles():

    return {
        "roles": get_question_service().get_roles()
    }


@router.get("/topics")
def get_topics(job_role: str):

    return {
        "job_role": job_role,
        "topics": get_question_service().get_topics(
            job_role
        )
    }


@router.get("/")
def get_questions(
    job_role: str,
    difficulty: str | None = None,
    topic: str | None = None,
    limit: int = Query(10, ge=1, le=100)
):

    questions = (
        get_question_service().get_questions(
            job_role,
            difficulty,
            topic,
            limit
        )
    )

    return {
        "count": len(questions),
        "questions": questions
    }