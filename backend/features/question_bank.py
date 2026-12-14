from flask import Blueprint, jsonify

from ..database import bank_questions, question_progress
from ..question_bank import STATUSES
from .common import json_body, record_activity, require_user

blueprint = Blueprint("question_bank", __name__)

VISIBLE = {"active": {"$ne": False}}
FIELDS = ("role", "category", "question", "reference_answer", "key_points")


@blueprint.route("/question-bank")
def list_questions():
    user_id = require_user()
    statuses = {
        item["question_id"]: item["status"]
        for item in question_progress.find({"user_id": user_id})
    }
    return jsonify({
        "questions": [
            {
                "id": question["_id"],
                **{field: question[field] for field in FIELDS},
                "status": statuses.get(question["_id"]),
            }
            for question in bank_questions.find(VISIBLE).sort("position", 1)
        ],
    })


@blueprint.route("/question-bank/<question_id>", methods=["PUT"])
def mark_question(question_id: str):
    user_id = require_user()
    if not bank_questions.find_one({"_id": question_id, **VISIBLE}):
        return jsonify({"success": False, "message": "Question not found"}), 404
    status = json_body().get("status")
    query = {"user_id": user_id, "question_id": question_id}
    if status is None:
        question_progress.delete_one(query)
    elif status in STATUSES:
        question_progress.update_one(query, {"$set": {"status": status}}, upsert=True)
        record_activity(user_id)
    else:
        return jsonify({"success": False, "message": "Choose confident or revisit"}), 400
    return jsonify({"success": True, "status": status})
