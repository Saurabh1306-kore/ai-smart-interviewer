from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.routes.accounts import authenticated_db

from backend.database.models import (
    InterviewSession,
    InterviewResponse
)

from backend.services.session_service import (
    session_data
)

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/history")
def interview_history(
    db: Session = Depends(authenticated_db)
):

    sessions = db.query(
        InterviewSession
    ).filter(InterviewSession.owner_id == db.info["owner_id"]).order_by(
        InterviewSession.id.desc()
    ).all()

    return {
        "total_sessions": len(sessions),
        "sessions": [
            session_data(s)
            for s in sessions
        ]
    }


@router.get("/stats")
def dashboard_statistics(
    db: Session = Depends(authenticated_db)
):

    sessions = db.query(
        InterviewSession
    ).filter(InterviewSession.owner_id == db.info["owner_id"]).all()

    completed = [
        s for s in sessions
        if s.status == "Completed"
    ]

    responses = db.query(
        InterviewResponse
    ).join(InterviewSession).filter(InterviewSession.owner_id == db.info["owner_id"]).all()

    scores = [
        r.predicted_score
        for r in responses
        if r.predicted_score is not None
    ]

    role_distribution = {}

    for session in sessions:

        role = session.job_role

        role_distribution[role] = (
            role_distribution.get(role, 0) + 1
        )

    return {

        "total_interviews": len(sessions),

        "completed_interviews": len(completed),

        "active_interviews": len(sessions) - len(completed),

        "total_answers": len(responses),

        "average_score": round(
            sum(scores) / len(scores), 2
        ) if scores else 0,

        "highest_score": max(scores) if scores else 0,

        "answers_requiring_review": sum(
            bool(r.review_required)
            for r in responses
        ),

        "role_distribution": role_distribution
    }
