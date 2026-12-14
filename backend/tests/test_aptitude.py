import unittest

from backend.aptitude import TEST_LENGTH, pick, score
from backend.aptitude_questions import APTITUDE_QUESTIONS, CATEGORIES
from backend.content import validate_aptitude

STORED = [{**item, "_id": item["id"]} for item in APTITUDE_QUESTIONS]


class AptitudeTests(unittest.TestCase):
    def test_built_in_questions_are_complete(self):
        ids = [item["id"] for item in APTITUDE_QUESTIONS]
        self.assertEqual(len(ids), len(set(ids)))
        for item in APTITUDE_QUESTIONS:
            with self.subTest(item["id"]):
                self.assertEqual(len(set(item["options"])), 4)
                self.assertTrue(item["explanation"])

    def test_a_test_has_the_right_questions(self):
        for category in CATEGORIES:
            chosen = pick(STORED, category)
            self.assertEqual(len(chosen), TEST_LENGTH)
            self.assertEqual({item["category"] for item in chosen}, {category})
        mixed = pick(STORED, "mixed")
        self.assertEqual(len({item["_id"] for item in mixed}), TEST_LENGTH)
        self.assertEqual({item["category"] for item in mixed}, set(CATEGORIES))

    def test_scoring_ignores_missing_and_invalid_answers(self):
        questions = STORED[:3]
        answers = {questions[0]["_id"]: questions[0]["answer"], questions[1]["_id"]: "0"}

        self.assertEqual(score(questions, answers), ([questions[0]["answer"], None, None], 1))

    def test_admin_form_keeps_the_correct_option(self):
        values, error = validate_aptitude({
            "category": "verbal", "question": "Q", "correct_option": "right",
            "wrong_options": ["a", "b", "c"], "explanation": "because",
        })
        self.assertIsNone(error)
        self.assertEqual(values["options"][values["answer"]], "right")


if __name__ == "__main__":
    unittest.main()
