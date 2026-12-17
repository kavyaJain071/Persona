from typing import Any


STORY_FIELD_LIMITS = {
    "title": 120,
    "situation": 2000,
    "task": 2000,
    "action": 2000,
    "result": 2000,
}


def validate_story(data: Any) -> tuple[dict[str, str], str | None]:
    """Return (cleaned story, error). Only the title is required, so drafts can be saved."""
    if not isinstance(data, dict):
        return {}, "Invalid story"
    story = {}
    for field, limit in STORY_FIELD_LIMITS.items():
        value = data.get(field, "")
        if not isinstance(value, str):
            return {}, f"{field.capitalize()} must be text"
        value = value.strip()
        if len(value) > limit:
            return {}, f"{field.capitalize()} must be {limit} characters or fewer"
        story[field] = value
    if not story["title"]:
        return {}, "Give your story a title"
    return story, None
