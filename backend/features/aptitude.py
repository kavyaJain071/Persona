from datetime import datetime

from flask import Blueprint, abort, jsonify

from ..aptitude import DURATION_SECONDS, GRACE_SECONDS, pick, score
from ..aptitude_questions import CATEGORIES
from ..database import aptitude_attempts, aptitude_questions, insert_document
from .common import IST, json_body, record_activity, require_user

blueprint = Blueprint("aptitude", __name__)


def _attempt(attempt_id: int) -> dict:
    attempt = aptitude_attempts.find_one({"_id": attempt_id, "user_id": require_user()})
    if attempt is None:
        abort(404)
    return attempt


def _seconds_left(attempt: dict) -> int:
    used = (datetime.now(IST) - attempt["started_at"]).total_seconds()
    return max(0, round(DURATION_SECONDS - used))


def _response(attempt: dict) -> dict:
    """Answers and explanations are only included once the test is submitted."""
    done = attempt["submitted_at"] is not None
    questions = []
    for index, item in enumerate(attempt["questions"]):
        question = {
            "id": item["_id"],
            "category": item["category"],
            "question": item["question"],
            "options": item["options"],
        }
        if done:
            question.update(
                answer=item["answer"],
                chosen=attempt["chosen"][index],
                explanation=item["explanation"],
            )
        questions.append(question)
    return {
        "id": attempt["_id"],
        "category": attempt["category"],
        "questions": questions,
        "submitted": done,
        "seconds_left": 0 if done else _seconds_left(attempt),
        "correct": attempt.get("correct"),
        "total": len(questions),
        "timed_out": attempt.get("timed_out", False),
    }


@blueprint.route("/aptitude")
def overview():
    user_id = require_user()
    attempts = aptitude_attempts.find({"user_id": user_id}).sort("_id", -1).limit(10)
    return jsonify({
        "categories": [*CATEGORIES, "mixed"],
        "attempts": [
            {
                "id": item["_id"],
                "category": item["category"],
                "submitted": item["submitted_at"] is not None,
                "correct": item.get("correct"),
                "total": len(item["questions"]),
                "date": item["started_at"].astimezone(IST).date().isoformat(),
            }
            for item in attempts
        ],
    })


@blueprint.route("/aptitude", methods=["POST"])
def start():
    user_id = require_user()
    category = json_body().get("category")
    if category not in (*CATEGORIES, "mixed"):
        return jsonify({"success": False, "message": "Choose a category"}), 400
    chosen = pick(list(aptitude_questions.find({"active": {"$ne": False}})), category)
    if not chosen:
        return jsonify({"success": False, "message": "No questions are available"}), 409
    # The questions are copied, so a later admin edit cannot change this test.
    attempt = insert_document("aptitude_attempts", {
        "user_id": user_id,
        "category": category,
        "questions": chosen,
        "started_at": datetime.now(IST),
        "submitted_at": None,
    })
    return jsonify({"success": True, "id": attempt["_id"]}), 201


@blueprint.route("/aptitude/<int:attempt_id>")
def get_attempt(attempt_id: int):
    return jsonify(_response(_attempt(attempt_id)))


@blueprint.route("/aptitude/<int:attempt_id>/submit", methods=["POST"])
def submit(attempt_id: int):
    attempt = _attempt(attempt_id)
    if attempt["submitted_at"] is None:
        answers = json_body().get("answers")
        now = datetime.now(IST)
        late = (now - attempt["started_at"]).total_seconds() > DURATION_SECONDS + GRACE_SECONDS
        chosen, correct = score(
            attempt["questions"], answers if isinstance(answers, dict) and not late else {}
        )
        changes = {"chosen": chosen, "correct": correct, "submitted_at": now, "timed_out": late}
        aptitude_attempts.update_one({"_id": attempt_id, "submitted_at": None}, {"$set": changes})
        record_activity(attempt["user_id"])
        attempt = aptitude_attempts.find_one({"_id": attempt_id})
    return jsonify(_response(attempt))
