from datetime import date, timedelta
from math import isfinite


RATINGS = {"again", "hard", "good", "easy"}


def schedule_next_review(
    rating: str,
    repetitions: int,
    interval_days: int,
    ease_factor: float,
    today: date | None = None,
) -> dict[str, int | float | str]:
    if rating not in RATINGS:
        raise ValueError("rating must be again, hard, good, or easy")
    if type(repetitions) is not int or repetitions < 0:
        raise ValueError("repetitions must be a non-negative integer")
    if type(interval_days) is not int or interval_days < 0:
        raise ValueError("interval_days must be a non-negative integer")
    if not isinstance(ease_factor, (int, float)) or not isfinite(ease_factor):
        raise ValueError("ease_factor must be a finite number")

    today = today or date.today()
    quality = {"again": 1, "hard": 3, "good": 4, "easy": 5}[rating]
    new_ease_factor = max(
        1.3,
        ease_factor + 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02),
    )

    if rating == "again":
        new_repetitions = 0
        new_interval = 0
    elif rating == "hard":
        new_repetitions = repetitions + 1
        new_interval = 1 if repetitions == 0 else (
            2 if repetitions == 1 else max(2, round(interval_days * (ease_factor - 0.15)))
        )
    elif rating == "good":
        new_repetitions = repetitions + 1
        new_interval = (
            1 if repetitions == 0
            else 6 if repetitions == 1
            else max(1, round(interval_days * ease_factor))
        )
    else:
        new_repetitions = repetitions + 1
        new_interval = (
            4 if repetitions == 0
            else 7 if repetitions == 1
            else max(1, round(interval_days * (ease_factor + 0.15)))
        )

    return {
        "repetitions": new_repetitions,
        "interval_days": new_interval,
        "ease_factor": round(new_ease_factor, 2),
        "due_on": (today + timedelta(days=new_interval)).isoformat(),
    }
