import unittest
from datetime import date, timedelta

from backend.topic_practice import schedule_next_review


class TopicPracticeScheduleTests(unittest.TestCase):
    def test_again_resets_progress_and_keeps_card_due_today(self):
        today = date(2026, 12, 12)

        schedule = schedule_next_review(
            "again",
            repetitions=4,
            interval_days=15,
            ease_factor=1.3,
            today=today,
        )

        self.assertEqual(schedule["repetitions"], 0)
        self.assertEqual(schedule["interval_days"], 0)
        self.assertEqual(schedule["due_on"], today.isoformat())
        self.assertEqual(schedule["ease_factor"], 1.3)

    def test_good_ratings_increase_review_intervals(self):
        today = date(2026, 12, 12)

        first = schedule_next_review("good", 0, 0, 2.5, today)
        second = schedule_next_review("good", 1, 1, first["ease_factor"], today)
        third = schedule_next_review("good", 2, 6, second["ease_factor"], today)

        self.assertEqual(first["interval_days"], 1)
        self.assertEqual(second["interval_days"], 6)
        self.assertEqual(third["interval_days"], 15)
        self.assertEqual(third["due_on"], (today + timedelta(days=15)).isoformat())

    def test_easy_rating_uses_longer_initial_interval(self):
        schedule = schedule_next_review(
            "easy",
            repetitions=0,
            interval_days=0,
            ease_factor=2.5,
            today=date(2026, 12, 12),
        )

        self.assertEqual(schedule["interval_days"], 4)
        self.assertEqual(schedule["repetitions"], 1)

    def test_invalid_rating_is_rejected(self):
        with self.assertRaises(ValueError):
            schedule_next_review("maybe", 0, 0, 2.5, date(2026, 12, 12))


if __name__ == "__main__":
    unittest.main()
