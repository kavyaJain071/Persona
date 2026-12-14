"""Timed aptitude tests: picking questions and scoring. No database access."""
import random

from .aptitude_questions import CATEGORIES

TEST_LENGTH = 20
DURATION_SECONDS = 20 * 60
# Allows for a slow connection when the timer submits at zero.
GRACE_SECONDS = 30


def pick(questions: list[dict], category: str) -> list[dict]:
    if category != "mixed":
        pool = [item for item in questions if item["category"] == category]
        return random.sample(pool, min(TEST_LENGTH, len(pool)))
    pools = [[item for item in questions if item["category"] == name] for name in CATEGORIES]
    for pool in pools:
        random.shuffle(pool)
    # Take one from each category in turn, so the mix stays even.
    chosen = []
    while len(chosen) < TEST_LENGTH and any(pools):
        for pool in pools:
            if pool and len(chosen) < TEST_LENGTH:
                chosen.append(pool.pop())
    return chosen


def score(questions: list[dict], answers: dict) -> tuple[list[int | None], int]:
    """Return (chosen option per question, number correct)."""
    chosen = []
    for question in questions:
        answer = answers.get(question["_id"])
        chosen.append(answer if type(answer) is int and 0 <= answer < 4 else None)
    correct = sum(item == question["answer"] for item, question in zip(chosen, questions))
    return chosen, correct
