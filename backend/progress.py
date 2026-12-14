"""Practice streaks and score summaries. Pure functions, no database access."""
from datetime import date, timedelta


DIMENSIONS = ("technical_score", "communication_score", "speech_score")


def streaks(days, today: date) -> dict:
    """Streaks from ISO date strings. A streak survives until a full day is missed."""
    practised = {date.fromisoformat(day) for day in days}
    longest = run = 0
    previous = None
    for day in sorted(practised):
        run = run + 1 if previous and day - previous == timedelta(days=1) else 1
        longest = max(longest, run)
        previous = day

    current = 0
    day = today if today in practised else today - timedelta(days=1)
    while day in practised:
        current += 1
        day -= timedelta(days=1)

    return {"current": current, "longest": longest, "practised_today": today in practised}


def average(values) -> int | None:
    numbers = [value for value in values if isinstance(value, (int, float))]
    return round(sum(numbers) / len(numbers)) if numbers else None


def weakest(items, key: str, score: str, limit: int = 3) -> list[dict]:
    """Groups with the lowest average score, lowest first."""
    groups: dict[str, list] = {}
    for item in items:
        if item.get(key) and isinstance(item.get(score), (int, float)):
            groups.setdefault(item[key], []).append(item[score])
    ranked = sorted(
        ({"name": name, "score": average(values), "count": len(values)} for name, values in groups.items()),
        key=lambda group: (group["score"], group["name"]),
    )
    return ranked[:limit]


def summarize(interviews: list[dict], questions: list[dict]) -> dict:
    """`interviews` are scored sessions, oldest first, each with a "label"."""
    return {
        "interview_count": len(interviews),
        "average_score": average(item.get("overall_score") for item in interviews),
        "dimensions": {
            name: average(item.get(name) for item in interviews) for name in DIMENSIONS
        },
        "trend": [
            {"date": item["date"], "label": item["label"], "score": round(item["overall_score"])}
            for item in interviews
            if isinstance(item.get("overall_score"), (int, float))
        ],
        "weak_types": weakest(questions, "question_type", "technical_score"),
        "weak_areas": weakest(interviews, "label", "overall_score"),
    }
