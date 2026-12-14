"""Mock interviews built from a pasted resume or job description.

The pasted text goes to the model and is not stored.
"""
from flask import Blueprint, current_app, jsonify

from ..prompts import build_custom_interview_prompt
from ..schemas import InterviewQuestionsOutput
from .common import create_interview, json_body, require_user

blueprint = Blueprint("mock", __name__)

MAX_LENGTH = 8000
MIN_LENGTH = 50
PASSING_SCORE = 60


def _error(message: str, status: int):
    return jsonify({"success": False, "message": message}), status


@blueprint.route("/mock-interview", methods=["POST"])
def create_mock_interview():
    user_id = require_user()
    data = json_body()
    resume = data.get("resume", "")
    job_description = data.get("job_description", "")
    if not isinstance(resume, str) or not isinstance(job_description, str):
        return _error("Paste plain text", 400)
    resume, job_description = resume.strip(), job_description.strip()
    if max(len(resume), len(job_description)) > MAX_LENGTH:
        return _error(f"Each box can hold {MAX_LENGTH} characters", 400)
    if len(resume) + len(job_description) < MIN_LENGTH:
        return _error("Paste your resume, a job description, or both", 400)
    if not current_app.extensions["ai_available"]():
        return _error("AI interviews are unavailable. Configure FLASK_API_KEY and restart the API.", 503)

    try:
        generated = current_app.extensions["generate_output"](
            build_custom_interview_prompt(resume, job_description),
            InterviewQuestionsOutput,
        )
    except Exception:
        current_app.logger.exception("Custom interview generation failed")
        return _error("Could not generate your interview. Please try again.", 500)

    title = (
        "Resume and job mock" if resume and job_description
        else "Resume mock" if resume
        else "Job description mock"
    )
    session_id = create_interview(
        {
            "user_id": user_id,
            "roadmap_id": None,
            "step_number": 0,
            "title": title,
            "passing_score": PASSING_SCORE,
        },
        generated["questions"],
    )
    return jsonify({"success": True, "session_id": session_id}), 201
