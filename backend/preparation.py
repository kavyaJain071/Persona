from datetime import date, timedelta
from math import ceil
from typing import Any


def _text_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [item.strip() for item in value if isinstance(item, str) and item.strip()]


def topic_index_from_task_key(task_key: str) -> int | None:
    """Zero-based topic index of a study task key such as "step-2-topic-3"."""
    _, separator, number = task_key.rpartition("-topic-")
    if not separator or not number.isdigit() or int(number) < 1:
        return None
    return int(number) - 1


def build_preparation_task_specs(roadmap: dict[str, Any]) -> list[dict[str, Any]]:
    roadmap_data = roadmap.get("roadmap_json") or {}
    steps = roadmap_data.get("roadmap") or []
    tasks = []

    for step_index, step in enumerate(steps):
        if not isinstance(step, dict):
            continue
        step_number = step.get("step_number")
        if type(step_number) is not int or step_number < 1:
            step_number = step_index + 1
        step_title = step.get("title") or f"Step {step_number}"
        objective = step.get("objective") or ""

        topics = step.get("topics") or []
        for topic_index, topic in enumerate(topics):
            if not isinstance(topic, dict):
                continue
            topic_name = topic.get("name") or f"Topic {topic_index + 1}"
            tasks.append({
                "task_key": f"step-{step_number}-topic-{topic_index + 1}",
                "step_number": step_number,
                "task_type": "study",
                "title": f"Study {topic_name}",
                "objective": objective,
                "topic_name": topic_name,
                "what_to_study": _text_list(topic.get("what_to_study")),
                "key_concepts": _text_list(topic.get("key_concepts")),
                "common_mistakes": _text_list(topic.get("common_mistakes")),
                "interview_focus": _text_list(topic.get("interview_focus")),
            })

        tasks.append({
            "task_key": f"step-{step_number}-mock-interview",
            "step_number": step_number,
            "task_type": "mock_interview",
            "title": f"Mock interview: {step_title}",
            "objective": objective,
            "topic_name": "",
            "what_to_study": [],
            "key_concepts": _text_list(step.get("evaluation_dimensions")),
            "common_mistakes": [],
            "interview_focus": [],
        })

    return tasks


def schedule_task_dates(
    task_count: int,
    weekly_hours: int,
    target_date: str = "",
    today: date | None = None,
) -> list[str]:
    if task_count <= 0:
        return []

    today = today or date.today()
    if type(weekly_hours) is not int or weekly_hours < 1:
        weekly_hours = 5

    study_days_per_week = min(7, weekly_hours)
    required_weeks = ceil(task_count / study_days_per_week)
    planning_days = required_weeks * 7

    if target_date:
        try:
            target = date.fromisoformat(target_date)
        except ValueError:
            target = None
        if target is not None:
            planning_days = min(
                planning_days,
                max(1, (target - today).days + 1),
            )

    study_day_offsets = {
        (session_index * 7) // study_days_per_week
        for session_index in range(study_days_per_week)
    }
    available_dates = [
        today + timedelta(days=day_offset)
        for day_offset in range(planning_days)
        if day_offset % 7 in study_day_offsets
    ]
    if not available_dates:
        available_dates = [today]

    return [
        available_dates[min(len(available_dates) - 1, index * len(available_dates) // task_count)].isoformat()
        for index in range(task_count)
    ]
