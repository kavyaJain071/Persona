"""Helpers shared by the feature blueprints and app.py."""
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import abort, request

from ..auth import current_user_id
from ..database import activity_days, insert_document, users

IST = ZoneInfo("Asia/Kolkata")


def require_user() -> int:
    user_id = current_user_id()
    if user_id is None:
        abort(401)
    return user_id


def require_admin() -> int:
    """Checked against the database every time, so removing rights is immediate."""
    user_id = require_user()
    if not users.find_one({"_id": user_id, "admin": True}):
        abort(403)
    return user_id


def json_body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def record_activity(user_id: int) -> None:
    """Remember that the student practised today, for streaks."""
    day = {"user_id": user_id, "day": datetime.now(IST).date().isoformat()}
    activity_days.update_one(day, {"$setOnInsert": day}, upsert=True)


def create_interview(details: dict, questions: list[dict]) -> int:
    """Store a new interview and its generated questions, returning its id."""
    interview = insert_document("interview_sessions", {
        **details,
        "current_question": 1,
        "total_questions": len(questions),
        "started_at": datetime.now(IST),
        "completed_at": None,
        "technical_score": None,
        "communication_score": None,
        "speech_score": None,
        "overall_score": None,
        "feedback_generated": False,
        "strengths": None,
        "weaknesses": None,
        "recommendations": None,
        "passed": False,
    })
    for question in questions:
        insert_document("interview_questions", {
            "session_id": interview["_id"],
            "question_order": question["order"],
            "question_type": question["question_type"],
            "difficulty_level": question["difficulty"],
            "question": question["question"],
            "thinking_time": question["thinking_time"],
            "time_limit": question["time_limit"],
            "reference_answer": question["reference_answer"],
            "evaluation_dimensions": question["evaluation_dimensions"],
            "expected_answer_points": question["expected_answer_points"],
            "transcript": None,
            "technical_score": None,
            "communication_score": None,
            "speech_score": None,
            "feedback": None,
            "answered": False,
        })
    return interview["_id"]
