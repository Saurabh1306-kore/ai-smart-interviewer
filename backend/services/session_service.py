from backend.services.interview_intelligence import summarize
from backend.services.conversation import conversation
import json
from datetime import datetime, timezone, timedelta

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError

from backend.database.models import (
    InterviewSession,
    InterviewResponse
)

from backend.services.question_service import (
    get_question_service
)

from backend.services.ml_service import (
    get_ml_service
)

from backend.services.adaptive_service import (
    adjust_difficulty,
    DIFFICULTY_LEVELS
)

from backend.services.feedback_service import (
    generate_feedback
)


def public_question(question):

    if question is None:
        return None

    return {
        key: question[key]
        for key in [
            "Question_ID",
            "Job_Role",
            "Difficulty",
            "Topic",
            "Question"
        ]
    }


# ==================================================
# 1. SELECT NEXT QUESTION
# ==================================================

def skipped_ids(session):
    return json.loads(session.skipped_questions_json or "[]")


def select_next_question(db, session, previous=None, feedback=None, exclude_current=False):

    service = get_question_service()

    pool = service.df[
        service.df["Job_Role"] == session.job_role
    ].copy()

    if session.topic:

        pool = pool[
            pool["Topic"] == session.topic
        ]

    answered_ids = {
        row.question_id
        for row in db.query(InterviewResponse)
        .filter_by(session_id=session.id)
        .all()
    }

    pool = pool[
        ~pool["Question_ID"].astype(str)
        .isin(answered_ids)
    ]

    if exclude_current:
        pool = pool[pool["Question_ID"].astype(str) != session.current_question_id]
    if pool.empty:
        return None
    if not session.adaptive_enabled:
        pool = pool[pool["Difficulty"] == session.current_difficulty]
    if pool.empty:
        return None
    fresh = pool[~pool["Question_ID"].astype(str).isin(skipped_ids(session))]
    if not fresh.empty:
        pool = fresh

    preferred = pool[
        pool["Difficulty"]
        == session.current_difficulty
    ]

    if preferred.empty:

        if not session.adaptive_enabled:
            return None

        current_index = DIFFICULTY_LEVELS.index(
            session.current_difficulty
        )

        distances = pool["Difficulty"].map(
            lambda level: abs(
                DIFFICULTY_LEVELS.index(level)
                - current_index
            )
        )

        preferred = pool[
            distances == distances.min()
        ]

    session.selection_reason = "Difficulty-matched question"
    if previous is not None and session.adaptive_enabled:
        related = preferred[preferred["Topic"] == previous["Topic"]]
        if not related.empty:
            missing = [str(k).lower() for k in (feedback or {}).get("missing_keywords", []) if str(k).strip()]
            def overlap(row):
                text = (str(row["Question"]) + " " + str(row["Expected_Keywords"])).lower()
                return sum(k in text for k in missing)
            ranks = related.apply(overlap, axis=1)
            if ranks.max() > 0:
                related = related[ranks == ranks.max()]
                session.selection_reason = "Follow-up targeting missing concepts"
            else:
                session.selection_reason = "Follow-up on previous topic"
            preferred = related
    if previous is not None and session.adaptive_enabled and len(preferred) > 1:
        history = db.query(InterviewResponse).filter_by(session_id=session.id).order_by(InterviewResponse.id.desc()).limit(10).all()
        from collections import Counter
        needs = Counter()
        for item in history:
            needs.update(set(str(k).lower().strip() for k in json.loads(item.feedback or "{}").get("missing_keywords", []) if str(k).strip()))
        def memory_rank(row):
            text = str(row["Question"]).lower() + " " + str(row["Expected_Keywords"]).lower()
            return sum(weight for key, weight in needs.items() if key in text)
        ranks = preferred.apply(memory_rank, axis=1)
        if ranks.max() > 0:
            preferred = preferred[ranks == ranks.max()]
            session.selection_reason = "Follow-up targeting concepts from recent answers"
    return preferred.sample(1).iloc[0].to_dict()


def navigate_question(db, session_id, action, current_id, target=None):
    session = get_session(db, session_id)
    if session.status != "In Progress" or session.current_question_id != current_id:
        raise HTTPException(409, "Interview question changed. Refresh and retry.")
    pending = skipped_ids(session)
    if action == "revisit":
        if target not in pending:
            raise HTTPException(400, "Question is not in the skipped list.")
        question = get_question_service().get_question_by_id(target)
        if question is None:
            raise HTTPException(404, "Question unavailable.")
        session.selection_reason = "Revisited question"
    else:
        question = select_next_question(db, session, exclude_current=True)
        if question is None:
            raise HTTPException(400, "No other question available. Answer this question or finish.")
        session.selection_reason = "Question postponed"
    next_id = str(question["Question_ID"])
    pending = [q for q in pending if q != next_id and q != current_id]
    pending.append(current_id)
    session.skipped_questions_json = json.dumps(pending)
    session.current_question_id = next_id
    session.current_difficulty = question["Difficulty"]
    db.commit()
    db.refresh(session)
    return {"session": session_data(session), "question": public_question(question)}


# ==================================================
# 2. SESSION INFORMATION
# ==================================================

def utc_iso(value):
    if value is None:
        return None
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.isoformat()


def deadline_passed(session):
    return bool(session.deadline_at and datetime.now(timezone.utc) >= datetime.fromisoformat(utc_iso(session.deadline_at)))


def session_data(session):

    return {
        "session_id": session.id,
        "skipped_questions": [public_question(q) for q in (get_question_service().get_question_by_id(i) for i in skipped_ids(session)) if q is not None],
        "selection_reason": session.selection_reason,
        "duration_minutes": session.duration_minutes,
        "deadline_at": utc_iso(session.deadline_at),
        "server_now": datetime.now(timezone.utc).isoformat(),
        "candidate_name": session.candidate_name,
        "job_role": session.job_role,
        "topic": session.topic,
        "interview_mode": session.interview_mode,
        "adaptive_enabled": session.adaptive_enabled,
        "initial_difficulty": session.initial_difficulty,
        "current_difficulty": session.current_difficulty,
        "total_questions": session.total_questions,
        "answered_questions": session.answered_questions,
        "average_score": round(
            session.average_score or 0, 2
        ),
        "status": session.status,
        "created_at": session.created_at,
        "completed_at": session.completed_at
    }


def get_session(db, session_id):

    session = db.get(
        InterviewSession,
        session_id
    )

    if session is None or not db.info.get("owner_id") or session.owner_id != db.info["owner_id"]:

        raise HTTPException(
            status_code=404,
            detail="Interview session not found."
        )

    if session.status == "In Progress" and deadline_passed(session):
        session.status = "Completed"
        session.current_question_id = None
        session.completed_at = session.deadline_at
        db.commit()
        db.refresh(session)

    return session


# ==================================================
# 3. START INTERVIEW
# ==================================================

def start_interview(db, request):

    service = get_question_service()

    pool = service.df[
        service.df["Job_Role"] == request.job_role
    ]

    if request.topic:

        pool = pool[
            pool["Topic"] == request.topic
        ]

    if not request.adaptive_enabled:

        pool = pool[
            pool["Difficulty"] == request.difficulty
        ]

    if pool.empty:

        raise HTTPException(
            status_code=400,
            detail="No matching questions available."
        )

    available = pool["Question_ID"].nunique()

    if request.duration_minutes is None and request.total_questions > available:

        raise HTTPException(
            status_code=400,
            detail=f"Only {available} questions available."
        )

    session = InterviewSession(

        owner_id=db.info["owner_id"],
        candidate_name=request.candidate_name,

        job_role=request.job_role,

        initial_difficulty=request.difficulty,

        current_difficulty=request.difficulty,

        topic=request.topic,

        interview_mode=request.interview_mode,

        adaptive_enabled=request.adaptive_enabled,

        total_questions=available if request.duration_minutes else request.total_questions,
        duration_minutes=request.duration_minutes,
        deadline_at=(datetime.now(timezone.utc) + timedelta(minutes=request.duration_minutes)) if request.duration_minutes else None,

        answered_questions=0,

        average_score=0.0,

        status="In Progress"
    )

    db.add(session)
    db.flush()

    question = select_next_question(db, session)

    if question is None:

        db.rollback()

        raise HTTPException(
            status_code=400,
            detail="Unable to select a question."
        )

    session.current_question_id = str(
        question["Question_ID"]
    )

    session.current_difficulty = question["Difficulty"]

    db.commit()
    db.refresh(session)

    return {
        "session": session_data(session),
        "question": public_question(question)
    }


# ==================================================
# 4. SUBMIT AND EVALUATE ANSWER
# ==================================================

def submit_answer(db, session_id, request):

    session = get_session(db, session_id)

    if session.status != "In Progress":

        raise HTTPException(
            status_code=400,
            detail="Interview is already completed."
        )

    if request.question_id != session.current_question_id:

        raise HTTPException(
            status_code=409,
            detail="This is not the current question."
        )

    question = (
        get_question_service()
        .get_question_by_id(request.question_id)
    )

    if question is None:

        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    evaluation = get_ml_service().evaluate(

        question=question["Question"],

        reference_answer=question["Answer"],

        candidate_answer=request.candidate_answer,

        expected_keywords=question["Expected_Keywords"],

        difficulty=question["Difficulty"],

        job_role=question["Job_Role"]
    )

    feedback = generate_feedback(
        request.candidate_answer,
        question["Expected_Keywords"],
        evaluation
    )

    response = InterviewResponse(

        session_id=session.id,

        question_id=request.question_id,

        question=question["Question"],

        candidate_answer=request.candidate_answer,

        reference_answer=question["Answer"],

        difficulty=question["Difficulty"],

        topic=question["Topic"],

        predicted_label=evaluation["predicted_label"],

        voting_label=evaluation["voting_label"],

        predicted_score=evaluation["predicted_score"],

        model_confidence=evaluation["model_confidence"],

        semantic_similarity=evaluation["semantic_similarity"],

        keyword_coverage=evaluation["keyword_coverage"],

        review_required=evaluation["review_required"],

        feedback=json.dumps(feedback)
    )

    db.add(response)

    try:
        db.flush()

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Question already answered."
        )

    responses = db.query(InterviewResponse).filter_by(
        session_id=session.id
    ).all()

    session.answered_questions = len(responses)

    session.average_score = sum(
        r.predicted_score for r in responses
    ) / len(responses)

    session.current_difficulty = adjust_difficulty(

        current_difficulty=question["Difficulty"],

        score=evaluation["predicted_score"],

        review_required=evaluation["review_required"],

        adaptive_enabled=session.adaptive_enabled
    )

    session.skipped_questions_json = json.dumps([i for i in skipped_ids(session) if i != request.question_id])
    next_question = None

    if not deadline_passed(session) and session.answered_questions < session.total_questions:

        next_question = select_next_question(
            db, session, previous=question, feedback=feedback
        )

    if next_question is None:

        session.status = "Completed"

        session.completed_at = datetime.now(
            timezone.utc
        )

        session.current_question_id = None

    else:

        session.current_question_id = str(
            next_question["Question_ID"]
        )
        session.skipped_questions_json = json.dumps([i for i in skipped_ids(session) if i != session.current_question_id])

        session.current_difficulty = (
            next_question["Difficulty"]
        )

    db.commit()
    db.refresh(session)

    return {

        "session": session_data(session),

        "evaluation": evaluation,

        "personalized_feedback": feedback,

        "reference_answer": question["Answer"],

        "next_question": public_question(next_question)
    }


# ==================================================
# 5. FINISH INTERVIEW MANUALLY
# ==================================================

def finish_interview(db, session_id):

    session = get_session(db, session_id)

    if session.status == "In Progress":

        session.status = "Completed"

        session.current_question_id = None

        session.completed_at = datetime.now(
            timezone.utc
        )

        db.commit()

    return get_results(db, session_id)


# ==================================================
# 6. GENERATE FINAL RESULTS
# ==================================================

def get_results(db, session_id):

    session = get_session(db, session_id)

    responses = db.query(InterviewResponse).filter_by(
        session_id=session_id
    ).order_by(InterviewResponse.id).all()

    label_counts = {
        "Relevant": 0,
        "Partially Relevant": 0,
        "Irrelevant": 0
    }

    topic_scores = {}
    answer_details = []

    for response in responses:

        label_counts[response.predicted_label] += 1

        topic_scores.setdefault(
            response.topic, []
        ).append(response.predicted_score)

        answer_details.append({

            "question_id": response.question_id,

            "question": response.question,

            "candidate_answer": response.candidate_answer,

            "reference_answer": response.reference_answer,

            "difficulty": response.difficulty,

            "topic": response.topic,

            "predicted_label": response.predicted_label,

            "voting_label": response.voting_label,

            "predicted_score": response.predicted_score,

            "model_confidence": response.model_confidence,

            "semantic_similarity": response.semantic_similarity,

            "keyword_coverage": response.keyword_coverage,

            "review_required": response.review_required,

            "feedback": json.loads(response.feedback)
        })

    topic_performance = [

        {
            "topic": topic,
            "average_score": round(
                sum(scores) / len(scores), 2
            ),
            "questions_answered": len(scores)
        }

        for topic, scores in topic_scores.items()
    ]

    topic_performance.sort(
        key=lambda item: item["average_score"],
        reverse=True
    )

    review_count = sum(
        bool(r.review_required)
        for r in responses
    )

    return {

        "session": session_data(session),

        "label_distribution": label_counts,

        "topic_performance": topic_performance,

        "answers_requiring_review": review_count,

        "answers": answer_details,
        "interview_intelligence": summarize(answer_details),
        "conversation": conversation(answer_details),

        "evaluation_notice": (
            "Scores are experimental ML estimates, "
            "not verified measures of candidate ability."
        )
    }
