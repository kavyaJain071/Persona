import unittest

from pydantic import ValidationError

from backend.schemas import (
    InterviewQuestionsOutput,
    OverallFeedback,
    TopicPracticeOutput,
)


class OutputSchemaTests(unittest.TestCase):
    def test_interview_output_requires_ten_ordered_questions(self):
        question = {
            "order": 1,
            "question_type": "technical",
            "difficulty": "easy",
            "question": "Explain the concept.",
            "thinking_time": 30,
            "time_limit": 60,
            "evaluation_dimensions": ["clarity"],
            "reference_answer": "A concise answer.",
            "expected_answer_points": ["Explain the concept"],
        }
        questions = [
            {**question, "order": order}
            for order in range(1, 11)
        ]

        parsed = InterviewQuestionsOutput(questions=questions)

        self.assertEqual(len(parsed.questions), 10)
        with self.assertRaises(ValidationError):
            InterviewQuestionsOutput(questions=questions[:-1])
        duplicate_order = [*questions[:-1], {**questions[-1], "order": 9}]
        with self.assertRaises(ValidationError):
            InterviewQuestionsOutput(questions=duplicate_order)

    def test_feedback_rejects_scores_outside_percentage_range(self):
        with self.assertRaises(ValidationError):
            OverallFeedback(
                technical_score=101,
                communication_score=80,
                speech_score=80,
                overall_score=80,
                passed=True,
                strengths=["strength"] * 5,
                weaknesses=["weakness"] * 5,
                recommendations=["recommendation"] * 5,
                summary="Summary",
            )

    def test_topic_practice_output_requires_five_supported_cards(self):
        card = {
            "practice_type": "concept",
            "question": "Explain the concept.",
            "expected_answer_points": ["Describe the core idea"],
            "reference_answer": "A concise explanation.",
        }

        parsed = TopicPracticeOutput(cards=[card] * 5)

        self.assertEqual(len(parsed.cards), 5)
        with self.assertRaises(ValidationError):
            TopicPracticeOutput(cards=[card] * 4)
        with self.assertRaises(ValidationError):
            TopicPracticeOutput(cards=[{**card, "practice_type": "unknown"}] * 5)


if __name__ == "__main__":
    unittest.main()
