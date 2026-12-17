import unittest

from backend.applications import validate_application


class ApplicationValidationTests(unittest.TestCase):
    def test_company_and_role_are_enough(self):
        values, error = validate_application({"company": " Acme ", "role": "Intern"})

        self.assertIsNone(error)
        self.assertEqual(values["company"], "Acme")
        self.assertEqual(values["status"], "saved")

    def test_rejects_bad_input(self):
        base = {"company": "Acme", "role": "Intern"}
        for change in (
            {"company": ""},
            {"status": "hired"},
            {"deadline": "soon"},
            {"interview_date": "2026-02-30"},
            {"link": "javascript:alert(1)"},
            {"link": "https://"},
            {"notes": "x" * 2001},
            {"role": 5},
        ):
            with self.subTest(change):
                self.assertIsNotNone(validate_application({**base, **change})[1])


if __name__ == "__main__":
    unittest.main()
