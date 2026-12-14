import unittest
from datetime import date, timedelta

from backend.preparation import (
    build_preparation_task_specs,
    schedule_task_dates,
    topic_index_from_task_key,
)


class PreparationTaskTests(unittest.TestCase):
    def test_builds_study_and_interview_tasks_from_roadmap(self):
        roadmap = {
            "roadmap_json": {
                "roadmap": [
                    {
                        "step_number": 2,
                        "title": "Data structures",
                        "objective": "Explain core data structures.",
                        "topics": [
                            {
                                "name": "Arrays",
                                "what_to_study": ["Review traversal"],
                                "key_concepts": ["Complexity"],
                                "common_mistakes": ["Off-by-one errors"],
                            },
                        ],
                        "evaluation_dimensions": ["Communication"],
                    },
                ],
            },
        }

        tasks = build_preparation_task_specs(roadmap)

        self.assertEqual([task["task_type"] for task in tasks], ["study", "mock_interview"])
        self.assertEqual(tasks[0]["what_to_study"], ["Review traversal"])
        self.assertEqual(tasks[0]["step_number"], 2)
        self.assertEqual(tasks[1]["title"], "Mock interview: Data structures")

    def test_schedules_tasks_using_weekly_hours_and_respects_target_date(self):
        today = date(2026, 1, 5)
        dates = schedule_task_dates(4, 2, today=today)

        self.assertEqual(
            dates,
            [
                today.isoformat(),
                (today + timedelta(days=3)).isoformat(),
                (today + timedelta(days=7)).isoformat(),
                (today + timedelta(days=10)).isoformat(),
            ],
        )

        target = today + timedelta(days=4)
        compressed_dates = schedule_task_dates(
            4,
            2,
            target_date=target.isoformat(),
            today=today,
        )
        self.assertTrue(all(today.isoformat() <= item <= target.isoformat() for item in compressed_dates))

    def test_older_roadmap_without_topics_still_gets_checkpoint(self):
        tasks = build_preparation_task_specs({
            "roadmap_json": {
                "roadmap": [{"title": "Communication", "topics": []}],
            },
        })

        self.assertEqual(len(tasks), 1)
        self.assertEqual(tasks[0]["task_type"], "mock_interview")


class TaskKeyTests(unittest.TestCase):
    def test_topic_index_is_read_from_study_task_keys_only(self):
        self.assertEqual(topic_index_from_task_key("step-2-topic-3"), 2)
        self.assertIsNone(topic_index_from_task_key("step-2-mock-interview"))


if __name__ == "__main__":
    unittest.main()
