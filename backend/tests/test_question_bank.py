import unittest

from backend.question_bank import QUESTIONS, QUESTION_IDS

# Listed here because importing backend.seed would connect to the database
# before the route tests can point it at their own one.
SEEDED_ROLES = {
    "Software Developer",
    "Frontend Developer",
    "Backend Developer",
    "Data Scientist",
    "Machine Learning Engineer",
    "Data Analyst",
    "QA / Test Engineer",
    "DevOps / Cloud Engineer",
    "Mobile App Developer",
    "Cybersecurity Analyst",
}


class QuestionBankTests(unittest.TestCase):
    def test_ids_are_unique(self):
        self.assertEqual(len(QUESTION_IDS), len(QUESTIONS))

    def test_every_seeded_role_has_questions(self):
        roles_with_questions = {question["role"] for question in QUESTIONS}

        self.assertLessEqual(SEEDED_ROLES, roles_with_questions)

    def test_every_question_is_complete(self):
        for question in QUESTIONS:
            with self.subTest(question["id"]):
                self.assertTrue(question["question"] and question["reference_answer"])
                self.assertTrue(question["key_points"])


if __name__ == "__main__":
    unittest.main()
