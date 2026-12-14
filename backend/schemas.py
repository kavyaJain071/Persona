from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


class RoadmapTopic(BaseModel):
    name: str
    language_used: str
    what_to_study: list[str]
    key_concepts: list[str]
    common_mistakes: list[str]
    interview_focus: list[str]


class CodingRoundPolicy(BaseModel):
    applicable: bool
    recommended_difficulty: str
    evaluation_criteria: list[str]


class RoadmapStep(BaseModel):
    step_number: int
    title: str
    objective: str
    estimated_duration: str
    topics: list[RoadmapTopic]
    evaluation_dimensions: list[str]
    coding_round_policy: CodingRoundPolicy
    interview_generation_guidance: list[str]
    passing_score: int
    completion_requirements: list[str]

    @field_validator("passing_score")
    @classmethod
    def passing_score_is_percentage(cls, value: int) -> int:
        if not 0 <= value <= 100:
            raise ValueError("passing_score must be between 0 and 100")
        return value


class RoadmapOutput(BaseModel):
    role: str
    estimated_total_duration: str
    roadmap: list[RoadmapStep]


class GeneratedQuestion(BaseModel):
    order: int
    question_type: Literal[
        "technical",
        "coding",
        "behavioral",
        "scenario",
        "rapid_fire",
    ]
    difficulty: str
    question: str
    thinking_time: int
    time_limit: int
    evaluation_dimensions: list[str]
    reference_answer: str
    expected_answer_points: list[str]

    @field_validator("order")
    @classmethod
    def question_order_is_positive(cls, value: int) -> int:
        if value < 1:
            raise ValueError("question order must be positive")
        return value

    @field_validator("thinking_time", "time_limit")
    @classmethod
    def time_values_are_non_negative(cls, value: int) -> int:
        if value < 0:
            raise ValueError("time values cannot be negative")
        return value


class InterviewQuestionsOutput(BaseModel):
    questions: list[GeneratedQuestion]

    @field_validator("questions")
    @classmethod
    def contains_ten_questions(
        cls, value: list[GeneratedQuestion]
    ) -> list[GeneratedQuestion]:
        if len(value) != 10:
            raise ValueError("exactly 10 interview questions are required")
        if sorted(question.order for question in value) != list(range(1, 11)):
            raise ValueError("question orders must be unique and range from 1 to 10")
        return value


class QuestionFeedback(BaseModel):
    question_order: int
    technical_score: float
    communication_score: float
    speech_score: float
    feedback: str

    @field_validator("question_order")
    @classmethod
    def question_order_is_positive(cls, value: int) -> int:
        if value < 1:
            raise ValueError("question order must be positive")
        return value

    @field_validator(
        "technical_score",
        "communication_score",
        "speech_score",
    )
    @classmethod
    def scores_are_percentages(cls, value: float) -> float:
        if not 0 <= value <= 100:
            raise ValueError("scores must be between 0 and 100")
        return value


class OverallFeedback(BaseModel):
    technical_score: float
    communication_score: float
    speech_score: float
    overall_score: float
    passed: bool
    strengths: list[str]
    weaknesses: list[str]
    recommendations: list[str]
    summary: str

    @field_validator(
        "technical_score",
        "communication_score",
        "speech_score",
        "overall_score",
    )
    @classmethod
    def scores_are_percentages(cls, value: float) -> float:
        if not 0 <= value <= 100:
            raise ValueError("scores must be between 0 and 100")
        return value

    @field_validator("strengths", "weaknesses", "recommendations")
    @classmethod
    def contains_five_items(cls, value: list[str]) -> list[str]:
        if len(value) != 5:
            raise ValueError("exactly 5 items are required")
        return value


class InterviewFeedbackOutput(BaseModel):
    questions: list[QuestionFeedback]
    overall: OverallFeedback

    @model_validator(mode="after")
    def contains_feedback_for_ten_questions(self) -> "InterviewFeedbackOutput":
        if len(self.questions) != 10:
            raise ValueError("feedback for exactly 10 questions is required")
        if sorted(question.question_order for question in self.questions) != list(
            range(1, 11)
        ):
            raise ValueError("feedback question orders must range from 1 to 10")
        return self


class TopicPracticeCardOutput(BaseModel):
    practice_type: Literal["concept", "application", "scenario", "behavioral", "coding"]
    question: str = Field(min_length=1)
    expected_answer_points: list[str] = Field(min_length=1)
    reference_answer: str = Field(min_length=1)


class TopicPracticeOutput(BaseModel):
    cards: list[TopicPracticeCardOutput]

    @field_validator("cards")
    @classmethod
    def contains_five_cards(
        cls, value: list[TopicPracticeCardOutput]
    ) -> list[TopicPracticeCardOutput]:
        if len(value) != 5:
            raise ValueError("exactly 5 topic practice cards are required")
        return value


class CodeReviewOutput(BaseModel):
    time_complexity: str
    space_complexity: str
    strengths: list[str]
    improvements: list[str]
    summary: str
