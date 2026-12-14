"""Countdown plans for a company or event. Pure functions, no database access."""
from datetime import date, timedelta


ROUNDS = ("aptitude", "coding", "technical", "hr")
MAX_CODING_TASKS = 8
DIFFICULTY_ORDER = {"easy": 0, "medium": 1, "hard": 2}


def _task(title: str, objective: str, link: str, problem_id: str | None = None) -> dict:
    return {
        "title": title,
        "objective": objective,
        "link": link,
        **({"problem_id": problem_id} if problem_id else {}),
    }


def choose_problems(problems: list[dict], topics: list[str], solved: set[str]) -> list[dict]:
    """Unsolved problems, matching topics first, easiest first."""
    wanted = {topic.lower() for topic in topics}
    unsolved = [item for item in problems if item["_id"] not in solved]
    unsolved.sort(key=lambda item: (
        not wanted.intersection(topic.lower() for topic in item["topics"]),
        DIFFICULTY_ORDER.get(item["difficulty"], 1),
        item.get("position", 0),
    ))
    return unsolved[:MAX_CODING_TASKS]


def build_tasks(rounds: list[str], problems: list[dict]) -> list[dict]:
    tasks = []
    if "aptitude" in rounds:
        for name in ("Quantitative", "Logical reasoning", "Verbal ability"):
            tasks.append(_task(f"Aptitude test: {name}", "Take a timed test and read every explanation.", "/aptitude"))
    if "coding" in rounds:
        for item in problems:
            tasks.append(_task(
                f"Solve: {item['title']}",
                f"{item['difficulty'].capitalize()} problem on {', '.join(item['topics'])}.",
                f"/coding/{item['_id']}",
                item["_id"],
            ))
    if "technical" in rounds:
        tasks.append(_task("Revise technical questions", "Answer from memory, then compare.", "/questions"))
        tasks.append(_task("Mock interview from your resume", "Practise talking through your projects.", "/mock"))
    if "hr" in rounds:
        tasks.append(_task("Practise HR questions", "Say each answer out loud.", "/questions"))
        tasks.append(_task("Write two STAR stories", "Have examples ready for behavioural questions.", "/stories"))
    if tasks:
        tasks.append(_task("Final review", "Retry the questions you found hardest.", "/review"))
    return tasks


def spread_dates(count: int, today: date, target: date) -> list[str]:
    """Spread `count` tasks, in order, over the days before the target date."""
    days = max(1, (target - today).days)
    return [(today + timedelta(days=index * days // count)).isoformat() for index in range(count)]
