import unittest
from datetime import date

from backend.company_types import COMPANY_TYPES
from backend.content import validate_company, validate_event
from backend.prep_plan import build_tasks, choose_problems, spread_dates

PROBLEMS = [
    {"_id": "a", "title": "A", "difficulty": "hard", "topics": ["graphs"]},
    {"_id": "b", "title": "B", "difficulty": "easy", "topics": ["arrays"]},
    {"_id": "c", "title": "C", "difficulty": "medium", "topics": ["graphs"]},
]


class PrepPlanTests(unittest.TestCase):
    def test_matching_unsolved_problems_come_first(self):
        chosen = choose_problems(PROBLEMS, ["Graphs"], solved={"c"})

        self.assertEqual([item["_id"] for item in chosen], ["a", "b"])

    def test_tasks_follow_the_rounds(self):
        tasks = build_tasks(["coding"], PROBLEMS[:1])

        self.assertEqual([item["title"] for item in tasks], ["Solve: A", "Final review"])
        self.assertEqual(build_tasks([], []), [])

    def test_dates_stay_before_the_event(self):
        days = spread_dates(5, date(2026, 3, 1), date(2026, 3, 11))

        self.assertEqual(days, ["2026-03-01", "2026-03-03", "2026-03-05", "2026-03-07", "2026-03-09"])
        self.assertEqual(spread_dates(3, date(2026, 3, 1), date(2026, 3, 1)), ["2026-03-01"] * 3)

    def test_built_in_types_and_event_rules(self):
        for company in COMPANY_TYPES:
            self.assertIsNone(validate_company(company)[1])
        event = {"title": "Drive", "kind": "campus drive", "date": "2026-03-10", "description": "d"}
        self.assertIsNone(validate_event(event)[1])
        for change in ({"date": "soon"}, {"link": "javascript:alert(1)"}, {"registration_deadline": "2026-03-11"}):
            self.assertIsNotNone(validate_event({**event, **change})[1])


if __name__ == "__main__":
    unittest.main()
