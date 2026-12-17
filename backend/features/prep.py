"""Company profiles, upcoming events and the countdown plans made from them."""
from datetime import date, datetime

from flask import Blueprint, abort, jsonify

from ..database import (
    applications,
    coding_problems,
    coding_submissions,
    companies,
    events,
    insert_document,
    prep_plans,
    preparation_tasks,
)
from ..prep_plan import ROUNDS, build_tasks, choose_problems, spread_dates
from .common import IST, json_body, require_user

blueprint = Blueprint("prep", __name__)

VISIBLE = {"active": {"$ne": False}}
COMPANY_FIELDS = ("name", "description", "rounds", "topics", "notes")
EVENT_FIELDS = ("title", "company", "kind", "date", "registration_deadline", "link", "description")
MAX_PLANS = 10


def _today() -> date:
    return datetime.now(IST).date()


def _error(message: str, status: int = 400):
    return jsonify({"success": False, "message": message}), status


def _public(document: dict, fields) -> dict:
    return {"id": document["_id"], **{field: document.get(field) for field in fields}}


@blueprint.route("/companies")
def list_companies():
    require_user()
    return jsonify({"companies": [
        _public(item, COMPANY_FIELDS) for item in companies.find(VISIBLE).sort("position", 1)
    ]})


@blueprint.route("/events")
def list_events():
    require_user()
    upcoming = events.find({**VISIBLE, "date": {"$gte": _today().isoformat()}}).sort("date", 1)
    return jsonify({"events": [_public(item, EVENT_FIELDS) for item in upcoming]})


@blueprint.route("/prep-plans")
def list_plans():
    user_id = require_user()
    result = []
    for plan in prep_plans.find({"user_id": user_id}).sort("target_date", 1):
        statuses = [
            task["status"]
            for task in preparation_tasks.find({"user_id": user_id, "plan_id": plan["_id"]})
        ]
        result.append({
            "id": plan["_id"],
            "title": plan["title"],
            "target_date": plan["target_date"],
            "done": statuses.count("completed"),
            "total": len(statuses),
        })
    return jsonify({"plans": result})


def _company_by_name(name: str) -> dict | None:
    wanted = (name or "").strip().lower()
    return next(
        (item for item in companies.find(VISIBLE) if item["name"].lower() == wanted), None
    )


def _plan_source(data: dict, user_id: int):
    """Return (title, target date, company profile) for the requested plan."""
    today = _today().isoformat()
    if isinstance(data.get("event_id"), str):
        event = events.find_one({"_id": data["event_id"], **VISIBLE})
        if event is None:
            abort(404)
        return event["title"], event["date"], _company_by_name(event.get("company"))
    if type(data.get("application_id")) is int:
        application = applications.find_one({"_id": data["application_id"], "user_id": user_id})
        if application is None:
            abort(404)
        dates = [application.get(key) for key in ("deadline", "interview_date")]
        upcoming = sorted(item for item in dates if item and item >= today)
        return (
            f"{application['company']} {application['role']}",
            upcoming[0] if upcoming else "",
            _company_by_name(application["company"]),
        )
    company = companies.find_one({"_id": data.get("company_id"), **VISIBLE}) \
        if isinstance(data.get("company_id"), str) else None
    if company is None:
        abort(404)
    target = data.get("target_date")
    return f"{company['name']} preparation", target if isinstance(target, str) else "", company


@blueprint.route("/prep-plans", methods=["POST"])
def create_plan():
    user_id = require_user()
    title, target_text, company = _plan_source(json_body(), user_id)
    today = _today()
    try:
        target = date.fromisoformat(target_text)
    except ValueError:
        target = None
    if target is None or target < today or (target - today).days > 365:
        return _error("Choose a date from today up to a year ahead")
    if prep_plans.count_documents({"user_id": user_id}) >= MAX_PLANS:
        return _error(f"You can keep up to {MAX_PLANS} plans. Delete one first.")
    if prep_plans.find_one({"user_id": user_id, "title": title, "target_date": target_text}):
        return _error("You already have this plan")

    rounds = (company or {}).get("rounds") or list(ROUNDS)
    solved = set(coding_submissions.distinct("problem_id", {"user_id": user_id, "verdict": "accepted"}))
    problems = choose_problems(
        list(coding_problems.find(VISIBLE, {"tests": 0})), (company or {}).get("topics", []), solved
    )
    tasks = build_tasks(rounds, problems)
    if not tasks:
        return _error("There is nothing to schedule for this company")

    plan = insert_document("prep_plans", {
        "user_id": user_id,
        "title": title,
        "target_date": target_text,
        "created_at": datetime.now(IST),
    })
    for number, (task, day) in enumerate(zip(tasks, spread_dates(len(tasks), today, target)), 1):
        insert_document("preparation_tasks", {
            **task,
            "user_id": user_id,
            "roadmap_id": None,
            "plan_id": plan["_id"],
            "task_key": f"plan-{plan['_id']}-task-{number}",
            "roadmap_title": title,
            "step_number": 0,
            "task_type": "prep",
            "scheduled_date": day,
            "status": "pending",
            "completed_at": None,
            "created_at": datetime.now(IST),
        })
    return jsonify({"success": True, "id": plan["_id"], "tasks": len(tasks)}), 201


@blueprint.route("/prep-plans/<int:plan_id>", methods=["DELETE"])
def delete_plan(plan_id: int):
    query = {"_id": plan_id, "user_id": require_user()}
    if prep_plans.find_one(query) is None:
        abort(404)
    preparation_tasks.delete_many({"user_id": query["user_id"], "plan_id": plan_id})
    prep_plans.delete_one(query)
    return jsonify({"success": True})


def replan(user_id: int, today: date) -> None:
    """Move a student's unfinished plan tasks into the days still left."""
    for plan in prep_plans.find({"user_id": user_id}):
        pending = sorted(
            preparation_tasks.find({"user_id": user_id, "plan_id": plan["_id"], "status": "pending"}),
            key=lambda task: task["_id"],
        )
        if not pending:
            continue
        target = max(today, date.fromisoformat(plan["target_date"]))
        for task, day in zip(pending, spread_dates(len(pending), today, target)):
            preparation_tasks.update_one({"_id": task["_id"]}, {"$set": {"scheduled_date": day}})
