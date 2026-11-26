import json
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Any

from .database import initialize_database, mongo_db


SQLITE_PATH = Path(__file__).resolve().parents[1] / "instance" / "interview.db"
TABLES = {
    "user": "users",
    "role": "roles",
    "roadmap": "roadmaps",
    "roadmap_step_progress": "roadmap_step_progress",
    "interview_session": "interview_sessions",
    "interview_question": "interview_questions",
}
JSON_FIELDS = {
    "roadmap": {"roadmap_json"},
    "interview_session": {"strengths", "weaknesses", "recommendations"},
    "interview_question": {"evaluation_dimensions", "expected_answer_points"},
}
DATETIME_FIELDS = {
    "roadmap": {"created_at"},
    "roadmap_step_progress": {"completed_at"},
    "interview_session": {"started_at", "completed_at"},
}
BOOLEAN_FIELDS = {
    "user": {"admin"},
    "interview_session": {"feedback_generated", "passed"},
    "interview_question": {"answered"},
}


def _convert_value(table: str, field: str, value: Any) -> Any:
    if value is None:
        return None

    if field in JSON_FIELDS.get(table, set()):
        return json.loads(value)
    if field in DATETIME_FIELDS.get(table, set()):
        return datetime.fromisoformat(value)
    if field in BOOLEAN_FIELDS.get(table, set()):
        return bool(value)
    return value


def _convert_row(table: str, row: sqlite3.Row) -> dict[str, Any]:
    document = {
        field: _convert_value(table, field, value)
        for field, value in dict(row).items()
        if field != "id"
    }
    document["_id"] = row["id"]
    return document


def migrate(sqlite_path: Path = SQLITE_PATH) -> dict[str, int]:
    if not sqlite_path.is_file():
        raise FileNotFoundError(f"SQLite database not found: {sqlite_path}")

    initialize_database()
    counts: dict[str, int] = {}

    sqlite_uri = f"{sqlite_path.resolve().as_uri()}?mode=ro"
    with sqlite3.connect(sqlite_uri, uri=True) as connection:
        connection.row_factory = sqlite3.Row
        existing_tables = {
            row["name"]
            for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type = 'table'"
            )
        }
        missing_tables = set(TABLES) - existing_tables
        if missing_tables:
            missing = ", ".join(sorted(missing_tables))
            raise RuntimeError(f"SQLite tables missing from source: {missing}")

        for table, collection_name in TABLES.items():
            rows = connection.execute(f'SELECT * FROM "{table}"').fetchall()
            collection = mongo_db[collection_name]
            max_id = 0

            for row in rows:
                document = _convert_row(table, row)
                max_id = max(max_id, document["_id"])
                insert_fields = {
                    key: value
                    for key, value in document.items()
                    if key != "_id"
                }
                collection.update_one(
                    {"_id": document["_id"]},
                    {"$setOnInsert": insert_fields},
                    upsert=True,
                )

            if max_id:
                mongo_db.counters.update_one(
                    {"_id": collection_name},
                    {"$max": {"sequence": max_id}},
                    upsert=True,
                )

            counts[collection_name] = len(rows)

    return counts


if __name__ == "__main__":
    migrated_counts = migrate()
    for collection_name, count in migrated_counts.items():
        print(f"{collection_name}: {count} records processed")
