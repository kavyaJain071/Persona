from datetime import datetime

from flask import Blueprint, jsonify

from ..database import (
    activity_days,
    coding_submissions,
    interview_questions,
    interview_sessions,
    roadmaps,
    roles,
)
from ..progress import streaks, summarize
from .common import IST, require_user

blueprint = Blueprint("progress", __name__)


@blueprint.route("/progress")
def progress():
    user_id = require_user()
    role_titles = {role["_id"]: role.get("title") for role in roles.find()}
    roadmap_titles = {
        roadmap["_id"]: role_titles.get(roadmap["role_id"], "Interview preparation")
        for roadmap in roadmaps.find({"user_id": user_id})
    }
    scored = list(interview_sessions.find({
        "$or": [{"roadmap_id": {"$in": list(roadmap_titles)}}, {"user_id": user_id}],
        "feedback_generated": True,
    }).sort("started_at", 1))
    for interview in scored:
        title = roadmap_titles.get(interview.get("roadmap_id"))
        interview["label"] = (
            f"{title}, step {interview['step_number']}" if title
            else interview.get("title", "Mock interview")
        )
        interview["date"] = interview["started_at"].astimezone(IST).date().isoformat()

    questions = list(interview_questions.find(
        {"session_id": {"$in": [interview["_id"] for interview in scored]}}
    ))
    days = [item["day"] for item in activity_days.find({"user_id": user_id})]
    return jsonify({
        **summarize(scored, questions),
        "streak": streaks(days, datetime.now(IST).date()),
        "problems_solved": len(coding_submissions.distinct(
            "problem_id", {"user_id": user_id, "verdict": "accepted"}
        )),
    })
