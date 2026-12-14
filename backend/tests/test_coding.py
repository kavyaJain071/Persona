import unittest

from backend.coding import judge, normalize
from backend.coding_problems import PROBLEMS, build_tests
from backend.content import DIFFICULTIES, validate_problem


class ProblemTests(unittest.TestCase):
    def test_reference_solutions_agree_with_the_hand_written_samples(self):
        for problem in PROBLEMS:
            for case in problem["samples"]:
                with self.subTest(problem["id"], given=case["input"]):
                    self.assertEqual(problem["solve"](case["input"]), case["output"])

    def test_every_problem_would_pass_the_admin_form(self):
        ids = [problem["id"] for problem in PROBLEMS]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertGreaterEqual(len(ids), 30)
        for problem in PROBLEMS:
            with self.subTest(problem["id"]):
                self.assertIn(problem["difficulty"], DIFFICULTIES)
                self.assertIsNone(validate_problem({**problem, "tests": build_tests(problem)})[1])


class JudgeTests(unittest.TestCase):
    def test_trailing_space_is_ignored_but_content_is_not(self):
        self.assertEqual(normalize("1 2  \n3\n\n"), "1 2\n3")
        self.assertEqual(judge({"status": "ok", "stdout": "3 \n"}, "3"), "accepted")
        self.assertEqual(judge({"status": "ok", "stdout": "4"}, "3"), "wrong_answer")
        self.assertEqual(judge({"status": "time_limit", "stdout": "3"}, "3"), "time_limit")


if __name__ == "__main__":
    unittest.main()
