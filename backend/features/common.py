"""Helpers shared by the feature blueprints and app.py."""
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import abort, request, session

from ..database import activity_days

IST = ZoneInfo("Asia/Kolkata")


def require_user() -> int:
    user_id = session.get("user_id")
    if user_id is None:
        abort(401)
    return user_id


def json_body() -> dict:
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def record_activity(user_id: int) -> None:
    """Remember that the student practised today, for streaks."""
    day = {"user_id": user_id, "day": datetime.now(IST).date().isoformat()}
    activity_days.update_one(day, {"$setOnInsert": day}, upsert=True)
