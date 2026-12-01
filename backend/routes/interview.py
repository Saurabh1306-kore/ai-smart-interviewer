from fastapi import APIRouter, HTTPException, Depends
from backend.routes.accounts import authenticated_db

from backend.schemas.interview import (
    AnswerEvaluationRequest
)

from backend.services.ml_service import (
    get_ml_service
)

from backend.services.question_service import (
    get_question_service
)

router = APIRouter(
    prefix="/api/interview",
    tags=["Interview"]
)


@router.post("/evaluate")
def evaluate_answer(
    request: AnswerEvaluationRequest,
    db=Depends(authenticated_db)
):

    question = (
        get_question_service().get_question_by_id(
            request.question_id
        )
    )

    if question is None:

        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    if not request.candidate_answer.strip():

        raise HTTPException(
            status_code=400,
            detail="Answer cannot be empty."
        )

    result = get_ml_service().evaluate(

        question=question["Question"],

        reference_answer=question["Answer"],

        candidate_answer=request.candidate_answer,

        expected_keywords=question[
            "Expected_Keywords"
        ],

        difficulty=question["Difficulty"],

        job_role=question["Job_Role"]
    )

    return {

        "question_id": request.question_id,

        "question": question["Question"],

        "candidate_answer":
            request.candidate_answer,

        "reference_answer": question["Answer"],

        "expected_keywords":
            question["Expected_Keywords"],

        "evaluation": result
    }
from fastapi import Depends
from sqlalchemy.orm import Session

from backend.routes.accounts import authenticated_db

from backend.schemas.interview import (
    StartInterviewRequest,
    SubmitAnswerRequest
)

from backend.services import session_service


@router.post("/start")
def start_session(
    request: StartInterviewRequest,
    db: Session = Depends(authenticated_db)
):

    return session_service.start_interview(
        db, request
    )


@router.post("/{session_id}/answer")
def submit_session_answer(
    session_id: int,
    request: SubmitAnswerRequest,
    db: Session = Depends(authenticated_db)
):

    return session_service.submit_answer(
        db, session_id, request
    )


@router.get("/{session_id}")
def get_session_status(
    session_id: int,
    db: Session = Depends(authenticated_db)
):

    session = session_service.get_session(
        db, session_id
    )

    question = None

    if session.current_question_id:

        question = (
            get_question_service()
            .get_question_by_id(
                session.current_question_id
            )
        )

    return {
        "session": session_service.session_data(session),
        "question": session_service.public_question(question)
    }


@router.post("/{session_id}/finish")
def finish_session(
    session_id: int,
    db: Session = Depends(authenticated_db)
):

    return session_service.finish_interview(
        db, session_id
    )


@router.get("/{session_id}/results")
def get_session_results(
    session_id: int,
    db: Session = Depends(authenticated_db)
):

    return session_service.get_results(
        db, session_id
    )

from fastapi.responses import Response
from backend.services.report_service import build_report

@router.get("/{session_id}/report")
def download_report(session_id: int, db: Session = Depends(authenticated_db)):
    data = session_service.get_results(db, session_id)
    if data['session']['status'] != 'Completed':
        raise HTTPException(status_code=409, detail='Finish the interview before downloading the report.')
    return Response(build_report(data), media_type='application/pdf', headers={'Content-Disposition': f'attachment; filename="interview_{session_id}.pdf"', 'Cache-Control': 'no-store'})

from pydantic import BaseModel
from typing import Literal

class NavigateQuestionRequest(BaseModel):
    action: Literal["skip", "revisit"]
    current_id: str
    target: str | None = None

@router.post("/{session_id}/navigate")
def navigate_question(session_id: int, request: NavigateQuestionRequest, db: Session = Depends(authenticated_db)):
    return session_service.navigate_question(db, session_id, request.action, request.current_id, request.target)
