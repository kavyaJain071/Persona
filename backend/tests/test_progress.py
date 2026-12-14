import unittest
from datetime import date

from backend.progress import streaks, summarize


class StreakTests(unittest.TestCase):
    def test_streak_counts_back_from_today_or_yesterday(self):
        days = ["2026-03-01", "2026-03-02", "2026-03-03", "2026-03-05"]

        self.assertEqual(streaks(days, date(2026, 3, 4))["current"], 3)
        self.assertEqual(streaks(days, date(2026, 3, 5))["current"], 1)
        self.assertEqual(streaks(days, date(2026, 3, 7))["current"], 0)
        self.assertEqual(streaks(days, date(2026, 3, 7))["longest"], 3)

    def test_no_practice_yet(self):
        self.assertEqual(
            streaks([], date(2026, 3, 1)),
            {"current": 0, "longest": 0, "practised_today": False},
        )


class SummaryTests(unittest.TestCase):
    def test_averages_and_weakest_groups(self):
        interviews = [
            {"date": "2026-03-01", "label": "A", "overall_score": 40, "technical_score": 30},
            {"date": "2026-03-02", "label": "B", "overall_score": 81, "technical_score": 70},
        ]
        questions = [
            {"question_type": "coding", "technical_score": 20},
            {"question_type": "behavioral", "technical_score": 90},
            {"question_type": "coding", "technical_score": None},
        ]

        summary = summarize(interviews, questions)

        self.assertEqual(summary["average_score"], 60)
        self.assertEqual(summary["dimensions"]["technical_score"], 50)
        self.assertIsNone(summary["dimensions"]["speech_score"])
        self.assertEqual(summary["weak_types"][0]["name"], "coding")
        self.assertEqual(summary["weak_areas"][0]["name"], "A")
        self.assertEqual([point["score"] for point in summary["trend"]], [40, 81])


if __name__ == "__main__":
    unittest.main()
