import os
from datetime import date, datetime, timedelta

from flask import Flask, abort, jsonify, request, session
from pymongo.errors import DuplicateKeyError
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

from .ai_workflow import create_generation_graph, generate_output
from .features import admin, applications, aptitude, coding, mock, prep, progress, question_bank
from .features.common import IST, create_interview, json_body, record_activity
from .database import (
    find_or_404,
    initialize_database,
    insert_document,
    interview_questions,
    interview_sessions,
    login_attempts,
    mongo_db,
    next_id,
    prep_plans,
    preparation_tasks,
    roadmap_progress,
    roadmaps,
    roles,
    star_stories,
    topic_practice_cards,
    users,
)
from .prompts import (
    build_feedback_prompt,
    build_interview_prompt,
    build_roadmap_prompt,
    build_topic_practice_prompt,
)
from .preparation import (
    build_preparation_task_specs,
    schedule_task_dates,
    topic_index_from_task_key,
)
from .schemas import (
    InterviewFeedbackOutput,
    InterviewQuestionsOutput,
    RoadmapOutput,
    TopicPracticeOutput,
)
from .stories import validate_story
from .topic_practice import schedule_next_review


app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY")
if not app.config["SECRET_KEY"]:
    raise ValueError("SECRET_KEY is not set")
app.config["SESSION_COOKIE_DOMAIN"] = False
app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true",
)

API_KEY = os.getenv("FLASK_API_KEY")
initialize_database()
generation_graph = create_generation_graph(API_KEY) if API_KEY else None
app.register_blueprint(question_bank.blueprint)
app.register_blueprint(applications.blueprint)
app.register_blueprint(progress.blueprint)
app.register_blueprint(mock.blueprint)
app.register_blueprint(admin.blueprint)
app.register_blueprint(coding.blueprint)
app.register_blueprint(aptitude.blueprint)
app.register_blueprint(prep.blueprint)
# Blueprints reach the model through these, so tests can replace it in one place.
app.extensions["ai_available"] = lambda: generation_graph is not None
app.extensions["generate_output"] = lambda prompt, schema: _generate_output(prompt, schema)


@app.errorhandler(HTTPException)
def handle_http_error(error):
    """The UI reads every response as JSON, including abort() errors."""
    messages = {401: "Please sign in again.", 404: "Not found."}
    return jsonify({
        "success": False,
        "message": messages.get(error.code, error.description),
    }), error.code


def _generate_output(prompt: str, output_schema):
    if generation_graph is None:
        return None
    return generate_output(generation_graph, prompt, output_schema)


def _owned_roadmap(roadmap_id: int) -> dict:
    user_id = session.get("user_id")
    if user_id is None:
        return abort(401)
    roadmap = roadmaps.find_one({
        "_id": roadmap_id,
        "user_id": user_id,
    })
    if roadmap is None:
        return abort(404)
    return roadmap


def _owned_interview(session_id: int) -> tuple[dict, dict]:
    user_id = session.get("user_id")
    if user_id is None:
        return abort(401)
    interview = interview_sessions.find_one({"_id": session_id})
    if interview is None:
        return abort(404)
    # Resume/job mocks have an owner of their own and no roadmap.
    if interview.get("roadmap_id") is None:
        if interview.get("user_id") != user_id:
            return abort(404)
        return interview, None
    roadmap = roadmaps.find_one({
        "_id": interview["roadmap_id"],
        "user_id": user_id,
    })
    if roadmap is None:
        return abort(404)
    return interview, roadmap


def _ensure_preparation_tasks(roadmap: dict, role_title: str, today: date) -> None:
    task_specs = build_preparation_task_specs(roadmap)
    scheduled_dates = schedule_task_dates(
        len(task_specs),
        roadmap.get("weekly_hours", 5),
        roadmap.get("target_date", ""),
        today,
    )
    created_at = datetime.now(IST)
    for task, scheduled_date in zip(task_specs, scheduled_dates):
        task_query = {
            "user_id": roadmap["user_id"],
            "roadmap_id": roadmap["_id"],
            "task_key": task["task_key"],
        }
        if preparation_tasks.find_one(task_query):
            continue
        try:
            preparation_tasks.update_one(
                task_query,
                {"$setOnInsert": {
                    "_id": next_id("preparation_tasks"),
                    **task,
                    "user_id": roadmap["user_id"],
                    "roadmap_id": roadmap["_id"],
                    "roadmap_title": role_title,
                    "scheduled_date": scheduled_date,
                    "status": "pending",
                    "completed_at": None,
                    "created_at": created_at,
                }},
                upsert=True,
            )
        except DuplicateKeyError:
            if preparation_tasks.find_one(task_query) is None:
                raise


def _preparation_task_response(task: dict, today: date) -> dict:
    scheduled_date = task["scheduled_date"]
    return {
        "id": task["_id"],
        "roadmap_id": task["roadmap_id"],
        "roadmap_title": task.get("roadmap_title", "Interview preparation"),
        "step_number": task["step_number"],
        "task_type": task["task_type"],
        "title": task["title"],
        "objective": task.get("objective", ""),
        "topic_name": task.get("topic_name", ""),
        "topic_index": topic_index_from_task_key(task.get("task_key", "")),
        "what_to_study": task.get("what_to_study", []),
        "key_concepts": task.get("key_concepts", []),
        "common_mistakes": task.get("common_mistakes", []),
        "interview_focus": task.get("interview_focus", []),
        "scheduled_date": scheduled_date,
        "is_overdue": scheduled_date < today.isoformat(),
        "plan_id": task.get("plan_id"),
        "link": task.get("link"),
    }


def _topic_practice_card_response(card: dict) -> dict:
    return {
        "id": card["_id"],
        "card_order": card["card_order"],
        "practice_type": card["practice_type"],
        "question": card["question"],
        "expected_answer_points": card["expected_answer_points"],
        "reference_answer": card["reference_answer"],
        "due_on": card["due_on"],
        "repetitions": card.get("repetitions", 0),
        "interval_days": card.get("interval_days", 0),
    }


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


MAX_FAILED_LOGINS = 5
LOGIN_WINDOW_MINUTES = 15


@app.route("/register", methods=["POST"])
def register():
    data = json_body()
    username = data.get("username")
    password = data.get("password")
    if not isinstance(username, str) or not username.strip():
        return jsonify({"success": False, "message": "Username is required"}), 400
    if not isinstance(password, str) or len(password) < 8:
        return jsonify({
            "success": False,
            "message": "Password must be at least 8 characters",
        }), 400
    username = username.strip()
    if len(username) > 50:
        return jsonify({
            "success": False,
            "message": "Username must be 50 characters or fewer",
        }), 400

    if users.find_one({"username": username}):
        return jsonify({
            "success": False,
            "message": "Username already exists",
        }), 400

    try:
        insert_document("users", {
            "username": username,
            "password_hash": generate_password_hash(password),
            "admin": False,
            "preparation_preferences": {
                "experience_level": "beginner",
                "weekly_hours": 5,
                "target_company": "",
                "target_date": "",
            },
        })
    except DuplicateKeyError:
        return jsonify({
            "success": False,
            "message": "Username already exists",
        }), 400

    return jsonify({"success": True}), 201


@app.route("/login", methods=["POST"])
def login():
    data = json_body()
    username = data.get("userNameTmp")
    password = data.get("password")
    if not isinstance(username, str) or not isinstance(password, str):
        return jsonify({
            "success": False,
            "message": "Invalid credentials",
        }), 401
    username = username.strip()
    # Keyed by address too, so a stranger cannot lock someone else out.
    attempt_key = f"{username.lower()}|{request.headers.get('X-Real-IP') or request.remote_addr}"
    since = datetime.now(IST) - timedelta(minutes=LOGIN_WINDOW_MINUTES)
    if login_attempts.count_documents({"key": attempt_key, "at": {"$gt": since}}) >= MAX_FAILED_LOGINS:
        return jsonify({
            "success": False,
            "message": f"Too many failed attempts. Try again in {LOGIN_WINDOW_MINUTES} minutes.",
        }), 429
    user = users.find_one({"username": username})

    if not user or not check_password_hash(user["password_hash"], password):
        login_attempts.insert_one({"key": attempt_key, "at": datetime.now(IST)})
        return jsonify({
            "success": False,
            "message": "Invalid credentials",
        }), 401

    login_attempts.delete_many({"key": attempt_key})
    session["user_id"] = user["_id"]
    session["user_name"] = user["username"]
    session.permanent = True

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
        "admin": bool(user.get("admin")),
        "preparation_preferences": user.get("preparation_preferences", {}),
    })


@app.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"success": True})


@app.route("/roadmaps")
def dashboard():
    user = users.find_one({"_id": session.get("user_id")})
    if not user:
        return jsonify({
            "success": False,
            "message": "Please sign in",
        }), 401

    result = []
    for roadmap in roadmaps.find({"user_id": user["_id"]}):
        role = roles.find_one({"_id": roadmap["role_id"]})
        if role:
            result.append({
                "roadmap_id": roadmap["_id"],
                "role_title": role.get("title"),
                "role_icon": role.get("icon"),
                "current_step": roadmap.get("current_step", 1),
                "step_count": len(roadmap.get("roadmap_json", {}).get("roadmap", [])),
                "target_company": roadmap.get("target_company", ""),
                "target_date": roadmap.get("target_date", ""),
            })

    return jsonify(result)


@app.route("/preparation-tasks")
def get_preparation_tasks():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    today = datetime.now(IST).date()
    user_roadmaps = list(roadmaps.find({"user_id": user_id}))
    for roadmap in user_roadmaps:
        role = roles.find_one({"_id": roadmap["role_id"]})
        _ensure_preparation_tasks(
            roadmap,
            role.get("title", "Interview preparation") if role else "Interview preparation",
            today,
        )

    pending_tasks = list(preparation_tasks.find({
        "user_id": user_id,
        "status": "pending",
    }))
    due_tasks = sorted(
        (
            task for task in pending_tasks
            if task["scheduled_date"] <= today.isoformat()
        ),
        key=lambda task: (task["scheduled_date"], task["roadmap_id"] or 0, task["step_number"], task["_id"]),
    )
    upcoming_tasks = [
        task for task in pending_tasks
        if task["scheduled_date"] > today.isoformat()
    ]
    upcoming_date = min(
        (task["scheduled_date"] for task in upcoming_tasks),
        default=None,
    )
    upcoming_tasks = sorted(
        (
            task for task in upcoming_tasks
            if task["scheduled_date"] == upcoming_date
        ),
        key=lambda task: (task["roadmap_id"] or 0, task["step_number"], task["_id"]),
    )

    return jsonify({
        "today": today.isoformat(),
        "has_roadmaps": bool(user_roadmaps) or bool(prep_plans.find_one({"user_id": user_id})),
        "tasks": [_preparation_task_response(task, today) for task in due_tasks],
        "upcoming_date": upcoming_date,
        "upcoming_tasks": [
            _preparation_task_response(task, today)
            for task in upcoming_tasks
        ],
    })


@app.route("/preparation-tasks/replan", methods=["POST"])
def replan_preparation_tasks():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    today = datetime.now(IST).date()
    for roadmap in roadmaps.find({"user_id": user_id}):
        pending = sorted(
            preparation_tasks.find({
                "user_id": user_id,
                "roadmap_id": roadmap["_id"],
                "status": "pending",
            }),
            key=lambda task: (task["step_number"], task["_id"]),
        )
        target_date = roadmap.get("target_date", "")
        dates = schedule_task_dates(
            len(pending),
            roadmap.get("weekly_hours", 5),
            target_date if target_date >= today.isoformat() else "",
            today,
        )
        for task, scheduled_date in zip(pending, dates):
            preparation_tasks.update_one(
                {"_id": task["_id"], "status": "pending"},
                {"$set": {"scheduled_date": scheduled_date}},
            )
    prep.replan(user_id, today)
    return jsonify({"success": True})


@app.route("/preparation-tasks/<int:task_id>", methods=["PATCH"])
def update_preparation_task(task_id: int):
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    data = json_body()
    action = data.get("action")
    if not isinstance(action, str) or action not in {"complete", "reschedule"}:
        return jsonify({"success": False, "message": "Invalid task action"}), 400

    task_query = {"_id": task_id, "user_id": user_id}
    task = preparation_tasks.find_one(task_query)
    if task is None:
        return jsonify({"success": False, "message": "Preparation task not found"}), 404

    if action == "complete":
        if task.get("status") == "completed":
            return jsonify({"success": True, "status": "completed"})
        result = preparation_tasks.update_one(
            {**task_query, "status": "pending"},
            {"$set": {
                "status": "completed",
                "completed_at": datetime.now(IST),
            }},
        )
        if result.matched_count == 0:
            return jsonify({
                "success": False,
                "message": "This task can no longer be completed.",
            }), 409
        record_activity(user_id)
        return jsonify({"success": True, "status": "completed"})

    scheduled_date = data.get("scheduled_date")
    if not isinstance(scheduled_date, str):
        return jsonify({"success": False, "message": "Choose a valid date"}), 400
    try:
        requested_date = date.fromisoformat(scheduled_date)
    except ValueError:
        return jsonify({"success": False, "message": "Choose a valid date"}), 400
    if requested_date.isoformat() != scheduled_date:
        return jsonify({"success": False, "message": "Choose a valid date"}), 400
    if requested_date < datetime.now(IST).date():
        return jsonify({
            "success": False,
            "message": "Tasks can only be rescheduled for today or a future date",
        }), 400
    if task.get("status") != "pending":
        return jsonify({
            "success": False,
            "message": "Completed tasks cannot be rescheduled",
        }), 409

    result = preparation_tasks.update_one(
        {**task_query, "status": "pending"},
        {"$set": {"scheduled_date": requested_date.isoformat()}},
    )
    if result.matched_count == 0:
        return jsonify({
            "success": False,
            "message": "This task can no longer be rescheduled.",
        }), 409
    return jsonify({
        "success": True,
        "scheduled_date": requested_date.isoformat(),
    })


@app.route("/topic-practice", methods=["POST"])
def get_topic_practice():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    data = json_body()
    roadmap_id = data.get("roadmap_id")
    step_number = data.get("step_number")
    topic_index = data.get("topic_index")
    if (
        type(roadmap_id) is not int
        or type(step_number) is not int
        or type(topic_index) is not int
        or topic_index < 0
    ):
        return jsonify({"success": False, "message": "Invalid topic practice request"}), 400

    roadmap = _owned_roadmap(roadmap_id)
    roadmap_steps = (roadmap.get("roadmap_json") or {}).get("roadmap") or []
    if not isinstance(roadmap_steps, list):
        return jsonify({"success": False, "message": "Roadmap topic not found"}), 404
    step = next(
        (
            item
            for item in roadmap_steps
            if isinstance(item, dict) and item.get("step_number") == step_number
        ),
        None,
    )
    topics = (step.get("topics") or []) if step else []
    if not isinstance(topics, list):
        return jsonify({"success": False, "message": "Roadmap topic not found"}), 404
    if step is None or topic_index >= len(topics) or not isinstance(topics[topic_index], dict):
        return jsonify({"success": False, "message": "Roadmap topic not found"}), 404

    topic = topics[topic_index]
    query = {
        "user_id": user_id,
        "roadmap_id": roadmap_id,
        "step_number": step_number,
        "topic_index": topic_index,
    }
    cards = list(topic_practice_cards.find(query).sort("card_order", 1))
    if len(cards) < 5:
        if generation_graph is None:
            return jsonify({
                "success": False,
                "message": "AI topic practice is unavailable. Configure FLASK_API_KEY and restart the API.",
            }), 503

        role = roles.find_one({"_id": roadmap["role_id"]})
        role_title = role.get("title", "Interview preparation") if role else "Interview preparation"
        prompt = build_topic_practice_prompt(
            role_title,
            step,
            topic,
            roadmap.get("experience_level", "beginner"),
        )
        try:
            generated = _generate_output(prompt, TopicPracticeOutput)
        except Exception:
            app.logger.exception("Topic practice generation failed")
            return jsonify({
                "success": False,
                "message": "Could not generate topic practice cards. Please try again.",
            }), 500

        created_at = datetime.now(IST)
        existing_orders = {card["card_order"] for card in cards}
        for card_order, card in enumerate(generated["cards"], start=1):
            if card_order in existing_orders:
                continue
            card_query = {**query, "card_order": card_order}
            try:
                topic_practice_cards.update_one(
                    card_query,
                    {"$setOnInsert": {
                        "_id": next_id("topic_practice_cards"),
                        **card,
                        **query,
                        "card_order": card_order,
                        "roadmap_title": role_title,
                        "topic_name": topic.get("name", "Roadmap topic"),
                        "due_on": datetime.now(IST).date().isoformat(),
                        "repetitions": 0,
                        "interval_days": 0,
                        "ease_factor": 2.5,
                        "last_reviewed_at": None,
                        "created_at": created_at,
                    }},
                    upsert=True,
                )
            except DuplicateKeyError:
                if topic_practice_cards.find_one(card_query) is None:
                    raise
        cards = list(topic_practice_cards.find(query).sort("card_order", 1))

    today = datetime.now(IST).date().isoformat()
    due_cards = [card for card in cards if card["due_on"] <= today]
    next_review_on = min(
        (card["due_on"] for card in cards if card["due_on"] > today),
        default=None,
    )
    return jsonify({
        "success": True,
        "roadmap_id": roadmap_id,
        "roadmap_title": cards[0].get("roadmap_title", "Interview preparation"),
        "step_number": step_number,
        "topic_index": topic_index,
        "topic_name": topic.get("name", "Roadmap topic"),
        "cards": [_topic_practice_card_response(card) for card in due_cards],
        "total_cards": len(cards),
        "next_review_on": next_review_on,
    })


@app.route("/topic-practice/reviews")
def get_topic_practice_reviews():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    today = datetime.now(IST).date().isoformat()
    due_cards = topic_practice_cards.find({
        "user_id": user_id,
        "due_on": {"$lte": today},
    })
    grouped_reviews = {}
    for card in due_cards:
        key = (
            card["roadmap_id"],
            card["step_number"],
            card["topic_index"],
        )
        review = grouped_reviews.setdefault(key, {
            "roadmap_id": card["roadmap_id"],
            "roadmap_title": card.get("roadmap_title", "Interview preparation"),
            "step_number": card["step_number"],
            "topic_index": card["topic_index"],
            "topic_name": card.get("topic_name", "Roadmap topic"),
            "due_count": 0,
        })
        review["due_count"] += 1

    reviews = sorted(
        grouped_reviews.values(),
        key=lambda item: (
            item["roadmap_id"],
            item["step_number"],
            item["topic_index"],
        ),
    )
    return jsonify({"today": today, "reviews": reviews})


@app.route("/topic-practice/cards/<int:card_id>/review", methods=["POST"])
def review_topic_practice_card(card_id: int):
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    data = json_body()
    rating = data.get("rating")
    if not isinstance(rating, str) or rating not in {"again", "hard", "good", "easy"}:
        return jsonify({
            "success": False,
            "message": "Choose Again, Hard, Good, or Easy after reviewing the answer.",
        }), 400

    card_query = {"_id": card_id, "user_id": user_id}
    card = topic_practice_cards.find_one(card_query)
    if card is None:
        return jsonify({"success": False, "message": "Practice card not found"}), 404

    today = datetime.now(IST).date()
    if card["due_on"] > today.isoformat():
        return jsonify({"success": False, "message": "This practice card is not due yet"}), 409
    schedule = schedule_next_review(
        rating,
        card.get("repetitions", 0),
        card.get("interval_days", 0),
        card.get("ease_factor", 2.5),
        today,
    )
    result = topic_practice_cards.update_one(
        {
            **card_query,
            "due_on": {"$lte": today.isoformat()},
            "last_reviewed_at": card.get("last_reviewed_at"),
        },
        {"$set": {
            **schedule,
            "last_reviewed_at": datetime.now(IST),
        }},
    )
    if result.matched_count == 0:
        return jsonify({
            "success": False,
            "message": "This practice card was already reviewed. Refresh your reviews.",
        }), 409

    record_activity(user_id)
    next_card = topic_practice_cards.find_one(
        {
            "user_id": user_id,
            "roadmap_id": card["roadmap_id"],
            "step_number": card["step_number"],
            "topic_index": card["topic_index"],
        },
        sort=[("due_on", 1)],
    )
    return jsonify({
        "success": True,
        "due_on": schedule["due_on"],
        "next_review_on": next_card["due_on"] if next_card else None,
        "repetitions": schedule["repetitions"],
        "interval_days": schedule["interval_days"],
    })


@app.route("/roles")
def get_roles():
    return jsonify([
        {
            "id": role["_id"],
            "title": role.get("title"),
            "description": role.get("description"),
            "icon": role.get("icon"),
        }
        for role in roles.find({"active": {"$ne": False}}).sort("_id", 1)
    ])


@app.route("/role/<int:id>")
def get_role(id):
    role = find_or_404(roles, {"_id": id})
    return jsonify({
        "id": role["_id"],
        "title": role.get("title"),
        "description": role.get("description"),
        "icon": role.get("icon"),
        "beginner_topics": role.get("beginner_topics"),
        "individual_topics": role.get("individual_topics"),
    })


@app.route("/generate-roadmap", methods=["POST"])
def generate_roadmap():
    data = json_body()
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False}), 401

    if generation_graph is None:
        return jsonify({
            "success": False,
            "message": "AI roadmap generation is unavailable. Configure FLASK_API_KEY and restart the API.",
        }), 503

    role_id = data.get("role_id")
    mode = data.get("mode")
    topics = data.get("topics")
    experience_level = data.get("experience_level", "beginner")
    target_company = data.get("target_company", "")
    weekly_hours = data.get("weekly_hours", 5)
    target_date = data.get("target_date", "")
    if (
        type(role_id) is not int
        or not isinstance(mode, str)
        or mode not in {"beginner", "focus", "ready"}
    ):
        return jsonify({"success": False, "message": "Invalid roadmap request"}), 400
    if not isinstance(topics, dict) or not topics:
        return jsonify({"success": False, "message": "Select at least one topic"}), 400
    if (
        not isinstance(experience_level, str)
        or experience_level not in {"beginner", "intermediate", "advanced"}
    ):
        return jsonify({"success": False, "message": "Invalid experience level"}), 400
    if not isinstance(target_company, str) or len(target_company) > 100:
        return jsonify({"success": False, "message": "Target company must be 100 characters or fewer"}), 400
    if type(weekly_hours) is not int or not 1 <= weekly_hours <= 40:
        return jsonify({"success": False, "message": "Weekly study time must be between 1 and 40 hours"}), 400
    if not isinstance(target_date, str):
        return jsonify({"success": False, "message": "Invalid target date"}), 400
    if target_date:
        try:
            parsed_target_date = date.fromisoformat(target_date)
        except ValueError:
            return jsonify({"success": False, "message": "Target date must be a valid date"}), 400
        if parsed_target_date < datetime.now(IST).date():
            return jsonify({"success": False, "message": "Target date cannot be in the past"}), 400

    role = find_or_404(roles, {"_id": role_id, "active": {"$ne": False}})
    preferences = {
        "experience_level": experience_level,
        "weekly_hours": weekly_hours,
        "target_company": target_company.strip(),
        "target_date": target_date,
    }
    users.update_one(
        {"_id": user_id},
        {"$set": {"preparation_preferences": preferences}},
    )
    prompt = build_roadmap_prompt(
        role["title"],
        mode,
        topics,
        experience_level,
        preferences["target_company"],
        weekly_hours,
        target_date,
    )

    try:
        roadmap_data = _generate_output(prompt, RoadmapOutput)
    except Exception:
        app.logger.exception("Roadmap generation failed")
        return jsonify({
            "success": False,
            "message": "Could not generate your roadmap. Please try again.",
        }), 500

    roadmap = insert_document("roadmaps", {
        "user_id": user_id,
        "role_id": role_id,
        "roadmap_json": roadmap_data,
        "current_step": 1,
        **preferences,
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
    roadmap = _owned_roadmap(id)

    return jsonify({
        "id": roadmap["_id"],
        "roadmap": roadmap["roadmap_json"],
        "current_step": roadmap.get("current_step", 1),
        "target_company": roadmap.get("target_company", ""),
        "experience_level": roadmap.get("experience_level", "beginner"),
        "weekly_hours": roadmap.get("weekly_hours", 5),
        "target_date": roadmap.get("target_date", ""),
    })


@app.route("/generate-interview", methods=["POST"])
def generate_interview():
    data = json_body()
    user_id = session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "message": "Please sign in"}), 401
    if generation_graph is None:
        return jsonify({
            "success": False,
            "message": "AI interview generation is unavailable. Configure FLASK_API_KEY and restart the API.",
        }), 503
    roadmap_id = data.get("roadmap_id")
    step_number = data.get("step_number")
    if type(roadmap_id) is not int or type(step_number) is not int:
        return jsonify({"success": False, "message": "Invalid interview request"}), 400

    roadmap = _owned_roadmap(roadmap_id)
    if step_number > roadmap.get("current_step", 1):
        return jsonify({
            "success": False,
            "message": "Complete the earlier roadmap steps before starting this interview.",
        }), 409

    active_interviews = interview_sessions.find({
        "roadmap_id": roadmap_id,
        "step_number": step_number,
    })
    for existing in active_interviews:
        if (
            existing["completed_at"] is None
            and existing["current_question"] <= existing["total_questions"]
        ):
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
    try:
        generated = _generate_output(prompt, InterviewQuestionsOutput)
    except Exception:
        app.logger.exception("Interview question generation failed")
        return jsonify({
            "success": False,
            "message": "Could not generate interview questions. Please try again.",
        }), 500

    session_id = create_interview(
        {"roadmap_id": roadmap_id, "step_number": step_number},
        generated["questions"],
    )
    return jsonify({
        "success": True,
        "session_id": session_id,
    })


@app.route("/fetch_interview/<int:session_id>")
def get_interview(session_id):
    interview, _ = _owned_interview(session_id)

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
    interview, _ = _owned_interview(session_id)
    if interview["current_question"] > interview["total_questions"]:
        return jsonify({
            "success": False,
            "message": "Interview is already complete",
        }), 409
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
    interview, _ = _owned_interview(session_id)
    if interview["current_question"] > interview["total_questions"]:
        return jsonify({
            "success": False,
            "message": "Interview is already complete",
        }), 409
    data = json_body()
    question_id = data.get("question_id")
    transcript = data.get("transcript", "")
    if type(question_id) is not int or not isinstance(transcript, str):
        return jsonify({"success": False, "message": "Invalid answer"}), 400
    question = find_or_404(interview_questions, {
        "_id": question_id,
        "session_id": session_id,
    })
    if question["question_order"] != interview["current_question"]:
        return jsonify({
            "success": False,
            "message": "This answer does not match the current question",
        }), 409

    # The session update below is the guard against answering twice. Not
    # requiring "unanswered" here lets a half-saved answer be submitted again.
    interview_questions.update_one(
        {"_id": question["_id"]},
        {"$set": {
            "transcript": transcript,
            "answered": True,
        }},
    )

    record_activity(session["user_id"])
    next_question_number = interview["current_question"] + 1
    update = {"current_question": next_question_number}

    if next_question_number > interview["total_questions"]:
        update["completed_at"] = datetime.now(IST)
        session_result = interview_sessions.update_one(
            {
                "_id": session_id,
                "current_question": interview["current_question"],
                "completed_at": None,
            },
            {"$set": update},
        )
        if session_result.modified_count != 1:
            return jsonify({
                "success": False,
                "message": "The interview has already advanced",
            }), 409
        return jsonify({"finished": True})

    session_result = interview_sessions.update_one(
        {
            "_id": session_id,
            "current_question": interview["current_question"],
            "completed_at": None,
        },
        {"$set": update},
    )
    if session_result.modified_count != 1:
        return jsonify({
            "success": False,
            "message": "The interview has already advanced",
        }), 409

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


def _complete_mock_task(roadmap: dict, step_number: int, completed_at: datetime) -> None:
    role = roles.find_one({"_id": roadmap["role_id"]})
    _ensure_preparation_tasks(
        roadmap,
        role.get("title", "Interview preparation") if role else "Interview preparation",
        completed_at.date(),
    )
    preparation_tasks.update_one(
        {
            "user_id": roadmap["user_id"],
            "roadmap_id": roadmap["_id"],
            "step_number": step_number,
            "task_type": "mock_interview",
            "status": "pending",
        },
        {"$set": {
            "status": "completed",
            "completed_at": completed_at,
        }},
    )


@app.route("/interview/<int:session_id>/feedback", methods=["GET"])
def interview_feedback(session_id):
    interview, roadmap = _owned_interview(session_id)

    if interview["current_question"] <= interview["total_questions"]:
        return jsonify({
            "success": False,
            "message": "Finish the interview to see its feedback.",
            "incomplete": True,
        }), 409

    if generation_graph is None and not interview.get("feedback_generated"):
        return jsonify({
            "success": False,
            "message": "AI feedback is unavailable. Configure FLASK_API_KEY and restart the API.",
        }), 503

    questions = _feedback_questions(session_id)
    if interview.get("feedback_generated"):
        return jsonify(_cached_feedback_response(interview, questions))

    prompt = build_feedback_prompt(questions)
    try:
        feedback = _generate_output(prompt, InterviewFeedbackOutput)
    except Exception:
        app.logger.exception("Interview feedback generation failed")
        return jsonify({
            "success": False,
            "message": "Could not generate interview feedback. Please try again.",
        }), 500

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
    passing_score = interview.get("passing_score")
    if roadmap is not None:
        roadmap_step = next(
            (
                step
                for step in roadmap["roadmap_json"]["roadmap"]
                if step["step_number"] == interview["step_number"]
            ),
            None,
        )
        if roadmap_step is None:
            return jsonify({
                "success": False,
                "message": "The roadmap step for this interview no longer exists",
            }), 409
        passing_score = roadmap_step["passing_score"]
    overall["passed"] = overall["overall_score"] >= passing_score
    if roadmap is not None:
        if overall["passed"]:
            roadmaps.update_one(
                {"_id": roadmap["_id"]},
                {"$max": {"current_step": interview["step_number"] + 1}},
            )
        roadmap_progress.update_one(
            {"roadmap_id": roadmap["_id"], "step_number": interview["step_number"]},
            {"$set": {"progress_info": overall["summary"]}},
        )

    completed_at = interview.get("completed_at") or datetime.now(IST)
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
    if roadmap is not None:
        _complete_mock_task(roadmap, interview["step_number"], completed_at)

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
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401
    data = json_body()

    match = {
        "$or": [{"roadmap.user_id": user_id}, {"user_id": user_id}],
        "completed_at": {"$ne": None},
    }
    roadmap_id = data.get("roadmap_id", -1)
    roadmap_step_id = data.get("roadmap_step_id", -1)
    if roadmap_id != -1:
        if type(roadmap_id) is not int:
            return jsonify({"success": False, "message": "Invalid roadmap filter"}), 400
        match["roadmap._id"] = roadmap_id
    if roadmap_step_id != -1:
        if type(roadmap_step_id) is not int:
            return jsonify({"success": False, "message": "Invalid step filter"}), 400
        match["step_number"] = roadmap_step_id

    results = mongo_db.interview_sessions.aggregate([
        {
            "$lookup": {
                "from": "roadmaps",
                "localField": "roadmap_id",
                "foreignField": "_id",
                "as": "roadmap",
            },
        },
        {"$unwind": {"path": "$roadmap", "preserveNullAndEmptyArrays": True}},
        {"$match": match},
        {
            "$lookup": {
                "from": "roles",
                "localField": "roadmap.role_id",
                "foreignField": "_id",
                "as": "role",
            },
        },
        {"$unwind": {"path": "$role", "preserveNullAndEmptyArrays": True}},
        {"$sort": {"started_at": -1}},
        {
            "$project": {
                "_id": 1,
                "roadmap_id": 1,
                "roadmap_title": "$role.title",
                "title": 1,
                "step_number": 1,
                "overall_score": 1,
                "technical_score": 1,
                "communication_score": 1,
                "speech_score": 1,
                "passed": 1,
                "feedback_generated": 1,
                "created_at": "$started_at",
            },
        },
    ])

    return jsonify({
        "past_interviews": [
            {
                "id": item["_id"],
                "roadmap_id": item["roadmap_id"],
                "roadmap_title": item.get("roadmap_title") or item.get("title"),
                "step_number": item["step_number"],
                "overall_score": item.get("overall_score"),
                "technical_score": item.get("technical_score"),
                "communication_score": item.get("communication_score"),
                "speech_score": item.get("speech_score"),
                "passed": item.get("passed"),
                "feedback_ready": bool(item.get("feedback_generated")),
                "created_at": item.get("created_at"),
            }
            for item in results
        ],
    })


WEAK_ANSWER_SCORE = 60


@app.route("/review-questions")
def review_questions():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    roadmap_roles = {
        roadmap["_id"]: roadmap["role_id"]
        for roadmap in roadmaps.find({"user_id": user_id})
    }
    role_titles = {role["_id"]: role.get("title") for role in roles.find()}
    interviews = {
        interview["_id"]: interview
        for interview in interview_sessions.find({
            "$or": [{"roadmap_id": {"$in": list(roadmap_roles)}}, {"user_id": user_id}],
            "feedback_generated": True,
        })
    }
    weak = interview_questions.find({
        "session_id": {"$in": list(interviews)},
        "technical_score": {"$lt": WEAK_ANSWER_SCORE},
    }).sort("technical_score", 1).limit(50)

    result = []
    for question in weak:
        interview = interviews[question["session_id"]]
        result.append({
            "id": question["_id"],
            "session_id": interview["_id"],
            "roadmap_title": interview.get("title") or role_titles.get(
                roadmap_roles.get(interview["roadmap_id"]), "Interview preparation"
            ),
            "step_number": interview["step_number"],
            **_feedback_question_response(question),
        })
    return jsonify({"threshold": WEAK_ANSWER_SCORE, "questions": result})


def _story_response(story: dict) -> dict:
    return {
        "id": story["_id"],
        **{field: story.get(field, "") for field in ("title", "situation", "task", "action", "result")},
    }


@app.route("/stories", methods=["GET", "POST"])
def stories():
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401

    if request.method == "GET":
        saved = star_stories.find({"user_id": user_id}).sort("_id", -1)
        return jsonify({"stories": [_story_response(story) for story in saved]})

    story, error = validate_story(json_body())
    if error:
        return jsonify({"success": False, "message": error}), 400
    document = insert_document("star_stories", {"user_id": user_id, **story})
    return jsonify({"success": True, "story": _story_response(document)}), 201


@app.route("/stories/<int:story_id>", methods=["PUT", "DELETE"])
def story_detail(story_id: int):
    user_id = session.get("user_id")
    if user_id is None:
        return jsonify({"success": False, "message": "Please sign in"}), 401
    query = {"_id": story_id, "user_id": user_id}
    if star_stories.find_one(query) is None:
        return jsonify({"success": False, "message": "Story not found"}), 404

    if request.method == "DELETE":
        star_stories.delete_one(query)
        return jsonify({"success": True})

    story, error = validate_story(json_body())
    if error:
        return jsonify({"success": False, "message": error}), 400
    star_stories.update_one(query, {"$set": story})
    return jsonify({"success": True, "story": _story_response({"_id": story_id, **story})})


@app.route("/roadmap/<int:id>", methods=["DELETE"])
def delete_roadmap(id):
    roadmap = _owned_roadmap(id)
    session_ids = [
        interview["_id"]
        for interview in interview_sessions.find({"roadmap_id": roadmap["_id"]})
    ]
    interview_questions.delete_many({"session_id": {"$in": session_ids}})
    interview_sessions.delete_many({"roadmap_id": roadmap["_id"]})
    roadmap_progress.delete_many({"roadmap_id": roadmap["_id"]})
    preparation_tasks.delete_many({"roadmap_id": roadmap["_id"]})
    topic_practice_cards.delete_many({"roadmap_id": roadmap["_id"]})
    roadmaps.delete_one({"_id": roadmap["_id"]})
    return jsonify({"success": True})


if __name__ == "__main__":
    app.run(host="0.0.0.0", debug=False)
