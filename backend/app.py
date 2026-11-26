import os
import time
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import Flask, jsonify, request, session
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from .ai_workflow import create_generation_graph, generate_output
from .database import (
    find_or_404,
    initialize_database,
    insert_document,
    interview_questions,
    interview_sessions,
    mongo_db,
    roadmap_progress,
    roadmaps,
    roles,
    users,
)
from .prompts import (
    build_feedback_prompt,
    build_interview_prompt,
    build_roadmap_prompt,
)
from .schemas import (
    InterviewFeedbackOutput,
    InterviewQuestionsOutput,
    RoadmapOutput,
)


app = Flask(__name__)
IST = ZoneInfo("Asia/Kolkata")
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
app.config["SESSION_COOKIE_DOMAIN"] = False
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=False,
)

API_KEY = os.getenv("FLASK_API_KEY")
if not API_KEY:
    raise ValueError("API_KEY is not set")

initialize_database()
generation_graph = create_generation_graph(API_KEY)


@app.route("/register", methods=["POST"])
def register():
    data = request.get_json()
    username = data.get("username")
    password = data.get("password")

    if users.find_one({"username": username}):
        return jsonify({
            "success": False,
            "message": "Username already exists",
        }), 400

    insert_document("users", {
        "username": username,
        "password_hash": generate_password_hash(password),
        "admin": False,
    })

    return jsonify({"success": True}), 201


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json()
    username = data.get("userNameTmp")
    password = data.get("password")
    user = users.find_one({"username": username})

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({
            "success": False,
            "message": "Invalid credentials",
        }), 401

    session["user_id"] = user["_id"]
    session["user_name"] = user["username"]

    return jsonify({
        "success": True,
        "username": user["username"],
    })


@app.route("/me")
def me():
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"authenticated": False}), 401

    user = users.find_one({"_id": user_id})
    if not user:
        return jsonify({"authenticated": False}), 401

    return jsonify({
        "authenticated": True,
        "username": user["username"],
    })


@app.route("/logout", methods=["POST"])
def logout():
    session.clear()
    time.sleep(0.5)
    return jsonify({"success": True})


@app.route("/roadmaps")
def dashboard():
    user = users.find_one({"_id": session.get("user_id")})
    if not user:
        return jsonify({
            "success": False,
            "message": "User not found/ Login to continue",
        }), 404

    result = []
    for roadmap in roadmaps.find({"user_id": user["_id"]}):
        role = roles.find_one({"_id": roadmap["role_id"]})
        if role:
            result.append({
                "roadmap_id": roadmap["_id"],
                "role_title": role.get("title"),
                "role_icon": role.get("icon"),
            })

    return jsonify(result)


@app.route("/roles")
def get_roles():
    return jsonify([
        {
            "id": role["_id"],
            "title": role.get("title"),
            "description": role.get("description"),
        }
        for role in roles.find()
    ])


@app.route("/role/<int:id>")
def get_role(id):
    role = find_or_404(roles, {"_id": id})
    return jsonify({
        "id": role["_id"],
        "title": role.get("title"),
        "description": role.get("description"),
        "beginner_topics": role.get("beginner_topics"),
        "individual_topics": role.get("individual_topics"),
    })


@app.route("/generate-roadmap", methods=["POST"])
def generate_roadmap():
    data = request.get_json()
    role_id = data["role_id"]
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False}), 401

    role = find_or_404(roles, {"_id": role_id})
    prompt = build_roadmap_prompt(role["title"], data["mode"], data["topics"])

    try:
        roadmap_data = generate_output(
            generation_graph,
            prompt,
            RoadmapOutput,
        )
    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error),
        }), 500

    roadmap = insert_document("roadmaps", {
        "user_id": user_id,
        "role_id": role_id,
        "roadmap_json": roadmap_data,
        "current_step": 1,
        "created_at": datetime.now(IST),
    })

    for step in roadmap_data["roadmap"]:
        insert_document("roadmap_step_progress", {
                "roadmap_id": roadmap["_id"],
                "step_number": step["step_number"],
                "progress_info": "",
                "completed_at": None,
            })

    return jsonify({
        "success": True,
        "roadmap_id": roadmap["_id"],
    })


@app.route("/roadmap/<int:id>")
def get_roadmap(id):
    roadmap = find_or_404(roadmaps, {"_id": id})
    if roadmap["user_id"] != session.get("user_id"):
        return jsonify({"success": False}), 401

    return jsonify({
        "id": roadmap["_id"],
        "roadmap": roadmap["roadmap_json"],
        "current_step": roadmap.get("current_step", 1),
    })


@app.route("/generate-interview", methods=["POST"])
def generate_interview():
    data = request.get_json()
    print(data)
    roadmap_id = int(data["roadmap_id"])
    step_number = data["step_number"]
    user_id = session.get("user_id")
    roadmap = find_or_404(roadmaps, {"_id": roadmap_id})

    if roadmap["user_id"] != user_id:
        return jsonify({"success": False}), 401

    active_interviews = interview_sessions.find({
        "roadmap_id": roadmap_id,
    })
    for existing in active_interviews:
        if existing["current_question"] <= existing["total_questions"]:
            return jsonify({
                "success": True,
                "session_id": existing["_id"],
            })

    step = next(
        (
            item
            for item in roadmap["roadmap_json"]["roadmap"]
            if item["step_number"] == step_number
        ),
        None,
    )
    if not step:
        return jsonify({
            "success": False,
            "message": "Step not found",
        }), 404

    progress = roadmap_progress.find_one({
        "roadmap_id": roadmap_id,
        "step_number": step_number,
    })
    past_feedback = (
        progress.get("progress_info") or "Not given any interview yet"
        if progress
        else "Not given any interview yet"
    )
    prompt = build_interview_prompt(step, past_feedback)
    generated = generate_output(
        generation_graph,
        prompt,
        InterviewQuestionsOutput,
    )

    interview = insert_document("interview_sessions", {
        "roadmap_id": roadmap_id,
        "step_number": step_number,
        "current_question": 1,
        "total_questions": 10,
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

    for question in generated["questions"]:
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

    return jsonify({
        "success": True,
        "session_id": interview["_id"],
    })


@app.route("/fetch_interview/<int:session_id>")
def get_interview(session_id):
    interview = interview_sessions.find_one({"_id": session_id})
    if not interview:
        return jsonify({
            "success": False,
            "message": "Interview not found",
        }), 404

    questions = interview_questions.find(
        {"session_id": session_id}
    ).sort("question_order", 1)

    return jsonify({
        "success": True,
        "session_id": interview["_id"],
        "step_number": interview["step_number"],
        "questions": [
            {
                "id": question["_id"],
                "order": question["question_order"],
                "type": question["question_type"],
                "difficulty": question["difficulty_level"],
                "question": question["question"],
            }
            for question in questions
        ],
    })


@app.route("/fetch_interview/<int:session_id>/current")
def current_question(session_id):
    interview = find_or_404(interview_sessions, {"_id": session_id})
    question = find_or_404(interview_questions, {
        "session_id": session_id,
        "question_order": interview["current_question"],
    })

    return jsonify({
        "question_number": interview["current_question"],
        "total_questions": interview["total_questions"],
        "question": {
            "id": question["_id"],
            "question": question["question"],
            "question_type": question["question_type"],
            "difficulty": question["difficulty_level"],
            "thinking_time": question["thinking_time"],
            "time_limit": question["time_limit"],
        },
    })


@app.route("/interview/<int:session_id>/answer", methods=["POST"])
def submit_answer(session_id):
    interview = find_or_404(interview_sessions, {"_id": session_id})
    data = request.get_json()
    question = find_or_404(interview_questions, {
        "_id": data["question_id"],
        "session_id": session_id,
    })

    interview_questions.update_one(
        {"_id": question["_id"]},
        {"$set": {
            "transcript": data.get("transcript"),
            "answered": True,
        }},
    )

    next_question_number = interview["current_question"] + 1
    update = {"current_question": next_question_number}

    if next_question_number > interview["total_questions"]:
        update["completed_at"] = datetime.now(IST)
        interview_sessions.update_one(
            {"_id": session_id},
            {"$set": update},
        )
        return jsonify({"finished": True})

    interview_sessions.update_one(
        {"_id": session_id},
        {"$set": update},
    )
    next_question = find_or_404(interview_questions, {
        "session_id": session_id,
        "question_order": next_question_number,
    })

    return jsonify({
        "finished": False,
        "question_number": next_question_number,
        "total_questions": interview["total_questions"],
        "next_question": {
            "id": next_question["_id"],
            "question": next_question["question"],
            "question_type": next_question["question_type"],
            "difficulty": next_question["difficulty_level"],
        },
    })


def _feedback_questions(session_id: int) -> list[dict]:
    return list(
        interview_questions.find(
            {"session_id": session_id}
        ).sort("question_order", 1)
    )


def _feedback_question_response(question: dict) -> dict:
    return {
        "order": question["question_order"],
        "question": question["question"],
        "reference_answer": question["reference_answer"],
        "expected_answer_points": question["expected_answer_points"],
        "user_answer": question.get("transcript"),
        "technical_score": question.get("technical_score"),
        "communication_score": question.get("communication_score"),
        "speech_score": question.get("speech_score"),
        "feedback": question.get("feedback"),
    }


def _cached_feedback_response(
    interview: dict,
    questions: list[dict],
) -> dict:
    return {
        "success": True,
        "cached": True,
        "roadmap_id": interview["roadmap_id"],
        "step_number": interview["step_number"],
        "overall_score": interview.get("overall_score"),
        "technical_score": interview.get("technical_score"),
        "communication_score": interview.get("communication_score"),
        "speech_score": interview.get("speech_score"),
        "passed": interview.get("passed"),
        "strengths": interview.get("strengths"),
        "weaknesses": interview.get("weaknesses"),
        "recommendations": interview.get("recommendations"),
        "questions": [
            _feedback_question_response(question)
            for question in questions
        ],
    }


@app.route("/interview/<int:session_id>/feedback", methods=["GET"])
def interview_feedback(session_id):
    user_id = session.get("user_id")
    interview = find_or_404(interview_sessions, {"_id": session_id})

    if interview["current_question"] < interview["total_questions"]:
        return jsonify({
            "success": False,
            "message": "interviewIncomplete",
        })

    roadmap = find_or_404(roadmaps, {"_id": interview["roadmap_id"]})
    progress = roadmap_progress.find_one({
        "roadmap_id": roadmap["_id"],
        "step_number": interview["step_number"],
    })

    if roadmap["user_id"] != user_id:
        return jsonify({
            "success": False,
            "message": "Unauthorized",
        }), 401

    questions = _feedback_questions(session_id)
    if interview.get("feedback_generated"):
        return jsonify(_cached_feedback_response(interview, questions))

    prompt = build_feedback_prompt(questions)
    feedback = generate_output(
        generation_graph,
        prompt,
        InterviewFeedbackOutput,
    )

    for result in feedback["questions"]:
        interview_questions.update_one(
            {
                "session_id": session_id,
                "question_order": result["question_order"],
            },
            {"$set": {
                "technical_score": result["technical_score"],
                "communication_score": result["communication_score"],
                "speech_score": result["speech_score"],
                "feedback": result["feedback"],
            }},
        )

    overall = feedback["overall"]
    if overall["passed"]:
        roadmaps.update_one(
            {"_id": roadmap["_id"]},
            {"$inc": {"current_step": 1}},
        )

    if progress:
        roadmap_progress.update_one(
            {"_id": progress["_id"]},
            {"$set": {"progress_info": overall["summary"]}},
        )

    completed_at = datetime.now(IST)
    interview_sessions.update_one(
        {"_id": session_id},
        {"$set": {
            "technical_score": overall["technical_score"],
            "communication_score": overall["communication_score"],
            "speech_score": overall["speech_score"],
            "overall_score": overall["overall_score"],
            "passed": overall["passed"],
            "strengths": overall["strengths"],
            "weaknesses": overall["weaknesses"],
            "recommendations": overall["recommendations"],
            "feedback_generated": True,
            "completed_at": completed_at,
        }},
    )

    return jsonify({
        "success": True,
        "cached": False,
        "roadmap_id": interview["roadmap_id"],
        "step_number": interview["step_number"],
        "overall_score": overall["overall_score"],
        "technical_score": overall["technical_score"],
        "communication_score": overall["communication_score"],
        "speech_score": overall["speech_score"],
        "passed": overall["passed"],
        "strengths": overall["strengths"],
        "weaknesses": overall["weaknesses"],
        "recommendations": overall["recommendations"],
        "questions": [
            _feedback_question_response(question)
            for question in _feedback_questions(session_id)
        ],
    })


@app.route("/past-interviews", methods=["POST"])
def past_interviews():
    user_id = session.get("user_id")
    data = request.get_json()

    match = {"roadmap.user_id": user_id}
    if data.get("roadmap_id") != -1:
        match["roadmap._id"] = data.get("roadmap_id")
    if data.get("roadmap_step_id") != -1:
        match["step_number"] = data.get("roadmap_step_id")

    results = mongo_db.interview_sessions.aggregate([
        {
            "$lookup": {
                "from": "roadmaps",
                "localField": "roadmap_id",
                "foreignField": "_id",
                "as": "roadmap",
            },
        },
        {"$unwind": "$roadmap"},
        {"$match": match},
        {
            "$lookup": {
                "from": "roles",
                "localField": "roadmap.role_id",
                "foreignField": "_id",
                "as": "role",
            },
        },
        {"$unwind": "$role"},
        {"$sort": {"started_at": -1}},
        {
            "$project": {
                "_id": 1,
                "roadmap_id": 1,
                "roadmap_title": "$role.title",
                "step_number": 1,
                "overall_score": 1,
                "technical_score": 1,
                "communication_score": 1,
                "speech_score": 1,
                "passed": 1,
                "created_at": "$started_at",
            },
        },
    ])

    return jsonify({
        "past_interviews": [
            {
                "id": item["_id"],
                "roadmap_id": item["roadmap_id"],
                "roadmap_title": item.get("roadmap_title"),
                "step_number": item["step_number"],
                "overall_score": item.get("overall_score"),
                "technical_score": item.get("technical_score"),
                "communication_score": item.get("communication_score"),
                "speech_score": item.get("speech_score"),
                "passed": item.get("passed"),
                "created_at": item.get("created_at"),
            }
            for item in results
        ],
    })


CORS(app, supports_credentials=True, origins=["http://localhost:5173"])


if __name__ == "__main__":
    app.run(debug=True)
