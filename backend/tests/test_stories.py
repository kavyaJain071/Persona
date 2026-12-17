import unittest

from backend.stories import validate_story


class StoryValidationTests(unittest.TestCase):
    def test_trims_text_and_allows_an_unfinished_draft(self):
        story, error = validate_story({"title": "  Hackathon  ", "situation": " Tight deadline "})

        self.assertIsNone(error)
        self.assertEqual(story["title"], "Hackathon")
        self.assertEqual(story["situation"], "Tight deadline")
        self.assertEqual(story["result"], "")

    def test_requires_a_title(self):
        _, error = validate_story({"title": "   "})

        self.assertEqual(error, "Give your story a title")

    def test_rejects_wrong_types_and_oversized_text(self):
        self.assertIsNotNone(validate_story([])[1])
        self.assertIsNotNone(validate_story({"title": 5})[1])
        self.assertIsNotNone(validate_story({"title": "ok", "action": "x" * 2001})[1])


if __name__ == "__main__":
    unittest.main()
