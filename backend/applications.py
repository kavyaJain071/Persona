from datetime import date
from typing import Any
from urllib.parse import urlsplit


STATUSES = ("saved", "applied", "online_test", "interview", "offer", "rejected")
TEXT_LIMITS = {"company": 100, "role": 100, "link": 500, "notes": 2000}
DATE_FIELDS = ("deadline", "interview_date")
FIELDS = ("company", "role", "status", "deadline", "interview_date", "link", "notes")


def validate_application(data: Any) -> tuple[dict[str, str], str | None]:
    """Return (cleaned application, error)."""
    if not isinstance(data, dict):
        return {}, "Invalid application"
    values = {field: data.get(field, "") for field in FIELDS}
    if any(not isinstance(value, str) for value in values.values()):
        return {}, "Every field must be text"
    values = {field: value.strip() for field, value in values.items()}

    for field, limit in TEXT_LIMITS.items():
        if len(values[field]) > limit:
            return {}, f"{field.capitalize()} must be {limit} characters or fewer"
    if not values["company"] or not values["role"]:
        return {}, "Company and role are required"
    values["status"] = values["status"] or "saved"
    if values["status"] not in STATUSES:
        return {}, "Choose a valid status"

    for field in DATE_FIELDS:
        if not values[field]:
            continue
        try:
            valid = date.fromisoformat(values[field]).isoformat() == values[field]
        except ValueError:
            valid = False
        if not valid:
            return {}, "Enter a valid date"

    if values["link"]:
        # Only web links: a "javascript:" link would run script when clicked.
        try:
            parts = urlsplit(values["link"])
            valid = parts.scheme in ("http", "https") and bool(parts.netloc)
        except ValueError:
            valid = False
        if not valid:
            return {}, "Links must start with http:// or https://"
    return values, None
