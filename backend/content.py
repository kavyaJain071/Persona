"""Validation for admin-managed content. Pure functions, no database access.

Each validator takes the submitted form and returns (stored values, error).
"""
import random
from datetime import date
from typing import Any
from urllib.parse import urlsplit


HR_ROLE = "HR and behavioral"
ROLE_ICONS = ("Code2", "Monitor", "Brain", "Database", "Bot")


class Invalid(ValueError):
    pass


def text(data: dict, field: str, limit: int, required: bool = True) -> str:
    value = data.get(field, "")
    label = field.replace("_", " ").capitalize()
    if not isinstance(value, str):
        raise Invalid(f"{label} must be text")
    value = value.strip()
    if required and not value:
        raise Invalid(f"{label} is required")
    if len(value) > limit:
        raise Invalid(f"{label} must be {limit} characters or fewer")
    return value


def text_list(data: dict, field: str, limit: int = 30, item_limit: int = 200) -> list[str]:
    value = data.get(field, [])
    label = field.replace("_", " ").capitalize()
    if not isinstance(value, list) or any(not isinstance(item, str) for item in value):
        raise Invalid(f"{label} must be a list")
    value = [item.strip() for item in value if item.strip()]
    if len(value) > limit or any(len(item) > item_limit for item in value):
        raise Invalid(f"{label} is too long")
    return value


def choice(data: dict, field: str, options, default: str | None = None) -> str:
    value = data.get(field) or default
    if value not in options:
        raise Invalid(f"Choose a valid {field.replace('_', ' ')}")
    return value


def flag(data: dict, field: str, default: bool = True) -> bool:
    value = data.get(field, default)
    if not isinstance(value, bool):
        raise Invalid(f"{field.capitalize()} must be yes or no")
    return value


def validator(build):
    """Turn a function that raises Invalid into one returning (values, error)."""
    def validate(data: Any) -> tuple[dict, str | None]:
        if not isinstance(data, dict):
            return {}, "Invalid request"
        try:
            values = build(data)
            values["active"] = flag(data, "active")
        except Invalid as error:
            return {}, str(error)
        return values, None
    return validate


def encode_topics(topics: list) -> str:
    """Store topics in the "Topic:Lang1,Lang2|Topic:" form the role page reads."""
    parts = []
    for topic in topics:
        name = topic["name"]
        languages = topic.get("languages", [])
        if any(mark in value for value in [name, *languages] for mark in ":|,"):
            raise Invalid("Topic and language names cannot contain : | or ,")
        parts.append(f"{name}:{','.join(languages)}")
    return "|".join(parts)


def decode_topics(encoded: str | None) -> list[dict]:
    topics = []
    for part in (encoded or "").split("|"):
        name, _, languages = part.partition(":")
        if name.strip():
            topics.append({
                "name": name.strip(),
                "languages": [item.strip() for item in languages.split(",") if item.strip()],
            })
    return topics


def _topics(data: dict, field: str) -> str:
    value = data.get(field, [])
    if not isinstance(value, list) or len(value) > 30:
        raise Invalid("Topics must be a list of at most 30")
    cleaned = []
    for item in value:
        if not isinstance(item, dict):
            raise Invalid("Invalid topic")
        cleaned.append({
            "name": text(item, "name", 60),
            "languages": text_list(item, "languages", 8, 30),
        })
    return encode_topics(cleaned)


@validator
def validate_role(data: dict) -> dict:
    values = {
        "title": text(data, "title", 80),
        "description": text(data, "description", 600),
        "icon": choice(data, "icon", ROLE_ICONS, "Code2"),
        "beginner_topics": _topics(data, "beginner_topics"),
        "individual_topics": _topics(data, "individual_topics"),
    }
    if values["title"] == HR_ROLE:
        raise Invalid("That title is reserved")
    if not values["individual_topics"]:
        raise Invalid("Add at least one individual topic")
    return values


@validator
def validate_bank_question(data: dict) -> dict:
    values = {
        "role": text(data, "role", 80),
        "category": text(data, "category", 60),
        "question": text(data, "question", 500),
        "reference_answer": text(data, "reference_answer", 4000),
        "key_points": text_list(data, "key_points", 10),
    }
    if not values["key_points"]:
        raise Invalid("Add at least one key point")
    return values


DIFFICULTIES = ("easy", "medium", "hard")


def _cases(data: dict, field: str, minimum: int, maximum: int) -> list[dict]:
    value = data.get(field, [])
    label = field.capitalize()
    if not isinstance(value, list) or not minimum <= len(value) <= maximum:
        raise Invalid(f"{label}: add between {minimum} and {maximum} cases")
    cases = []
    for case in value:
        given = case.get("input") if isinstance(case, dict) else None
        expected = case.get("output") if isinstance(case, dict) else None
        if not isinstance(given, str) or not isinstance(expected, str):
            raise Invalid(f"{label}: every case needs an input and an output")
        if len(given) > 200_000 or len(expected) > 60_000:
            raise Invalid(f"{label}: a case is too large")
        cases.append({"input": given, "output": expected})
    return cases


@validator
def validate_problem(data: dict) -> dict:
    values = {
        "title": text(data, "title", 100),
        "difficulty": choice(data, "difficulty", DIFFICULTIES),
        "topics": text_list(data, "topics", 8, 40),
        "statement": text(data, "statement", 5000),
        "input_format": text(data, "input_format", 1000),
        "output_format": text(data, "output_format", 1000),
        "samples": _cases(data, "samples", 1, 5),
        "tests": _cases(data, "tests", 1, 40),
    }
    if not values["topics"]:
        raise Invalid("Add at least one topic")
    return values


APTITUDE_CATEGORIES = ("quantitative", "logical", "verbal")


@validator
def validate_aptitude(data: dict) -> dict:
    correct = text(data, "correct_option", 200)
    wrong = text_list(data, "wrong_options", 3)
    if len(wrong) != 3 or len({correct, *wrong}) != 4:
        raise Invalid("Give three wrong options, all different from the correct one")
    question = text(data, "question", 600)
    options = [correct, *wrong]
    random.Random(question).shuffle(options)
    return {
        "category": choice(data, "category", APTITUDE_CATEGORIES),
        "question": question,
        "options": options,
        "answer": options.index(correct),
        "explanation": text(data, "explanation", 1000),
    }


PREP_ROUNDS = ("aptitude", "coding", "technical", "hr")
EVENT_KINDS = ("campus drive", "internship opening", "hackathon", "job fair")


def _date(data: dict, field: str, required: bool = True) -> str:
    value = text(data, field, 10, required)
    if not value:
        return ""
    try:
        valid = date.fromisoformat(value).isoformat() == value
    except ValueError:
        valid = False
    if not valid:
        raise Invalid(f"{field.replace('_', ' ').capitalize()} must be a valid date")
    return value


@validator
def validate_company(data: dict) -> dict:
    rounds = text_list(data, "rounds", 4, 20)
    if not rounds or any(item not in PREP_ROUNDS for item in rounds):
        raise Invalid(f"Rounds must be chosen from: {', '.join(PREP_ROUNDS)}")
    return {
        "name": text(data, "name", 80),
        "description": text(data, "description", 600),
        "rounds": rounds,
        "topics": text_list(data, "topics", 15, 40),
        "notes": text(data, "notes", 3000, required=False),
    }


@validator
def validate_event(data: dict) -> dict:
    link = text(data, "link", 500, required=False)
    if link:
        try:
            parts = urlsplit(link)
            valid = parts.scheme in ("http", "https") and bool(parts.netloc)
        except ValueError:
            valid = False
        if not valid:
            raise Invalid("Links must start with http:// or https://")
    values = {
        "title": text(data, "title", 120),
        "company": text(data, "company", 80, required=False),
        "kind": choice(data, "kind", EVENT_KINDS),
        "date": _date(data, "date"),
        "registration_deadline": _date(data, "registration_deadline", required=False),
        "link": link,
        "description": text(data, "description", 2000),
    }
    if values["registration_deadline"] > values["date"]:
        raise Invalid("The registration deadline cannot be after the event")
    return values
