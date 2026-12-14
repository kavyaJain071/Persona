import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from flask import abort
from pymongo import ASCENDING, DESCENDING, MongoClient, ReturnDocument


PROJECT_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(PROJECT_ROOT / ".env")

MONGODB_URI = os.getenv("MONGODB_URI", "mongodb://127.0.0.1:27017")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE")

mongo_client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=5000,
    tz_aware=True,
)
mongo_db = (
    mongo_client[MONGODB_DATABASE]
    if MONGODB_DATABASE
    else mongo_client.get_default_database("persona")
)

users = mongo_db["users"]
roles = mongo_db["roles"]
roadmaps = mongo_db["roadmaps"]
roadmap_progress = mongo_db["roadmap_step_progress"]
interview_sessions = mongo_db["interview_sessions"]
interview_questions = mongo_db["interview_questions"]
preparation_tasks = mongo_db["preparation_tasks"]
topic_practice_cards = mongo_db["topic_practice_cards"]
star_stories = mongo_db["star_stories"]
question_progress = mongo_db["question_progress"]
activity_days = mongo_db["activity_days"]
applications = mongo_db["applications"]
bank_questions = mongo_db["bank_questions"]
login_attempts = mongo_db["login_attempts"]
coding_problems = mongo_db["coding_problems"]
coding_submissions = mongo_db["coding_submissions"]
code_runs = mongo_db["code_runs"]
aptitude_questions = mongo_db["aptitude_questions"]
aptitude_attempts = mongo_db["aptitude_attempts"]
companies = mongo_db["companies"]
events = mongo_db["events"]
prep_plans = mongo_db["prep_plans"]


def initialize_database() -> None:
    mongo_client.admin.command("ping")
    users.create_index([("username", ASCENDING)], unique=True)
    star_stories.create_index([("user_id", ASCENDING)])
    applications.create_index([("user_id", ASCENDING)])
    login_attempts.create_index([("key", ASCENDING)])
    coding_submissions.create_index([("user_id", ASCENDING), ("problem_id", ASCENDING)])
    code_runs.create_index([("user_id", ASCENDING)])
    aptitude_attempts.create_index([("user_id", ASCENDING)])
    prep_plans.create_index([("user_id", ASCENDING)])
    code_runs.create_index([("at", ASCENDING)], expireAfterSeconds=120)
    login_attempts.create_index([("at", ASCENDING)], expireAfterSeconds=15 * 60)
    question_progress.create_index(
        [("user_id", ASCENDING), ("question_id", ASCENDING)],
        unique=True,
    )
    activity_days.create_index(
        [("user_id", ASCENDING), ("day", ASCENDING)],
        unique=True,
    )
    roadmaps.create_index([("user_id", ASCENDING)])
    roadmap_progress.create_index(
        [("roadmap_id", ASCENDING), ("step_number", ASCENDING)],
        unique=True,
    )
    preparation_tasks.create_index(
        [("user_id", ASCENDING), ("roadmap_id", ASCENDING), ("task_key", ASCENDING)],
        unique=True,
    )
    preparation_tasks.create_index(
        [("user_id", ASCENDING), ("status", ASCENDING), ("scheduled_date", ASCENDING)]
    )
    topic_practice_cards.create_index(
        [
            ("user_id", ASCENDING),
            ("roadmap_id", ASCENDING),
            ("step_number", ASCENDING),
            ("topic_index", ASCENDING),
            ("card_order", ASCENDING),
        ],
        unique=True,
    )
    topic_practice_cards.create_index(
        [("user_id", ASCENDING), ("due_on", ASCENDING)]
    )
    interview_sessions.create_index(
        [("roadmap_id", ASCENDING), ("started_at", DESCENDING)]
    )
    interview_questions.create_index(
        [("session_id", ASCENDING), ("question_order", ASCENDING)],
        unique=True,
    )


def next_id(collection_name: str) -> int:
    counter = mongo_db.counters.find_one_and_update(
        {"_id": collection_name},
        {"$inc": {"sequence": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return counter["sequence"]


def insert_document(collection_name: str, values: dict[str, Any]) -> dict[str, Any]:
    document = {"_id": next_id(collection_name), **values}
    mongo_db[collection_name].insert_one(document)
    return document


def find_or_404(collection, query: dict[str, Any]) -> dict[str, Any]:
    document = collection.find_one(query)
    if document is None:
        abort(404)
    return document
