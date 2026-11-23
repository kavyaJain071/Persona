import {
    CheckCircle2,
    XCircle,
    ChevronDown,
    ChevronUp,
    Home,
    RotateCcw,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";

function ProgressBar({ score }) {
    return (
        <div className="w-full flex items-center gap-4">
            <div className="flex-1 h-2 rounded-full bg-gray-200 overflow-hidden">
                <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-700"
                    style={{ width: `${score}%` }}
                />
            </div>

            <span className="text-sm font-medium text-gray-700 w-10 text-right">
                {score}
            </span>
        </div>
    );
}

function ScoreRow({ title, score }) {
    return (
        <div className="space-y-2">
            <div className="flex justify-between text-gray-700">
                <span>{title}</span>
                <span>{score}/100</span>
            </div>

            <ProgressBar score={score} />
        </div>
    );
}

export default function FeedbackPage() {
    const { sessionId  } = useParams();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [feedback, setFeedback] = useState(null);

    const [openQuestion, setOpenQuestion] = useState(null);

    const handleStartInterview = async () => {
        setLoading(true);
        
        const res = await fetch(
            "http://localhost:5000/generate-interview",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    roadmap_id: feedback.roadmap_id,
                    step_number: feedback.step_number,
                })
            }
        );

        const data = await res.json();

        if (data.success) {
            navigate(`/interview/${data.session_id}`);
        }

    };

    useEffect(() => {
        async function fetchFeedback() {
            const res = await fetch(
                `http://localhost:5000/interview/${sessionId}/feedback`,
                {
                    credentials: "include",
                }
            );

            const data = await res.json();

            if (data.success) {
                setFeedback(data);
            }
            else{
                navigate('/');
            }
            setLoading(false);
        }

        fetchFeedback();
    }, [sessionId]);

    if (loading) {
        return (
            <LoadingScreen></LoadingScreen>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-28 pb-16">

            <div className="max-w-5xl mx-auto px-6">

                {/* Heading */}

                <div className="mb-10">

                    <h1 className="text-4xl font-semibold text-gray-800">
                        Interview Feedback
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Review your interview performance and detailed feedback.
                    </p>

                </div>

                {/* Summary */}

                <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg p-6 mb-8">

                    <div className="flex justify-between items-center mb-6">

                        <div>
                            <h2 className="text-2xl font-semibold text-gray-800">
                                Interview Summary
                            </h2>

                            <p className="text-gray-500 text-sm mt-1">
                                Overall assessment of your interview performance
                            </p>
                        </div>

                        {feedback.passed ? (
                            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-green-50 border border-green-200 text-green-700 font-medium">
                                <CheckCircle2 size={18} />
                                Passed
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-50 border border-red-200 text-red-700 font-medium">
                                <XCircle size={18} />
                                Failed
                            </span>
                        )}

                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-5">

                        <div className="rounded-2xl border border-gray-200 bg-white/60 p-5">
                            <p className="text-sm text-gray-500">
                                Overall
                            </p>

                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {feedback.overall_score}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white/60 p-5">
                            <p className="text-sm text-gray-500">
                                Technical
                            </p>

                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {feedback.technical_score}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white/60 p-5">
                            <p className="text-sm text-gray-500">
                                Communication
                            </p>

                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {feedback.communication_score}
                            </h3>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white/60 p-5">
                            <p className="text-sm text-gray-500">
                                Speech
                            </p>

                            <h3 className="text-3xl font-bold text-gray-800 mt-2">
                                {feedback.speech_score}
                            </h3>
                        </div>

                    </div>

                </div>
                {/* Insights */}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

                    {/* Strengths */}
                    <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg p-8">
                        <h2 className="text-xl font-semibold text-gray-800 mb-5">
                            Strengths
                        </h2>

                        <ul className="space-y-3">
                            {feedback.strengths.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-3 text-gray-600"
                                >
                                    <span className="mt-2 h-2 w-2 rounded-full bg-indigo-600 shrink-0" />

                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Weaknesses */}
                    <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg p-8">
                        <h2 className="text-xl font-semibold text-gray-800 mb-5">
                            Weaknesses
                        </h2>

                        <ul className="space-y-3">
                            {feedback.weaknesses.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-3 text-gray-600"
                                >
                                    <span className="mt-2 h-2 w-2 rounded-full bg-gray-400 shrink-0" />

                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Recommendations */}
                    <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg p-8">
                        <h2 className="text-xl font-semibold text-gray-800 mb-5">
                            Recommendations
                        </h2>

                        <ul className="space-y-3">
                            {feedback.recommendations.map((item, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-3 text-gray-600"
                                >
                                    <span className="mt-2 h-2 w-2 rounded-full bg-indigo-600 shrink-0" />

                                    <span>{item}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                </div>
                {/* Question Accordion Starts Here */}
                {/* Question Accordion */}

                <div className="space-y-5 mt-16">

                    <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                        Question Review
                    </h2>

                    {feedback.questions.map((q, index) => {

                        const isOpen = openQuestion === index;

                        return (

                            <div
                                key={index}
                                className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg overflow-hidden transition-all duration-300 mt-8"
                            >

                                {/* Header */}

                                <button
                                    onClick={() =>
                                        setOpenQuestion(
                                            isOpen ? null : index
                                        )
                                    }
                                    className="w-full flex justify-between items-center p-6 hover:bg-gray-50 transition"
                                >

                                    <div className="text-left">

                                        <p className="text-sm text-gray-500">
                                            Question {q.order}
                                        </p>

                                        <h3 className="mt-1 text-lg font-semibold text-gray-800">
                                            {q.question}
                                        </h3>

                                    </div>

                                    <div className="flex items-center gap-6">

                                        <div className="text-right">

                                            <p className="text-xs text-gray-500">
                                                Technical
                                            </p>

                                            <p className="font-semibold text-gray-800">
                                                {q.technical_score}/100
                                            </p>

                                        </div>

                                        {isOpen ? (
                                            <ChevronUp
                                                className="text-gray-500"
                                            />
                                        ) : (
                                            <ChevronDown
                                                className="text-gray-500"
                                            />
                                        )}

                                    </div>

                                </button>

                                {/* Expanded Content */}
                                <div
                                    className={`grid transition-all duration-300 ${
                                        isOpen
                                            ? "grid-rows-[1fr]"
                                            : "grid-rows-[0fr]"
                                    }`}
                                >
                                    <div className="overflow-hidden">

                                        <div className="border-t border-gray-200 p-8 space-y-10">

                                            {/* Question */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-2">
                                                    Question
                                                </h4>

                                                <p className="text-gray-700 leading-8">
                                                    {q.question}
                                                </p>

                                            </div>

                                            {/* Reference */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-2">
                                                    Reference Answer
                                                </h4>

                                                <p className="text-gray-700 leading-8 whitespace-pre-wrap">
                                                    {q.reference_answer}
                                                </p>

                                            </div>

                                            {/* Expected Points */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-2">
                                                    Expected Answer Points
                                                </h4>

                                                <p className="text-gray-700 leading-8 whitespace-pre-wrap">
                                                    {q.expected_answer_points}
                                                </p>

                                            </div>

                                            {/* User Answer */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-2">
                                                    Your Answer
                                                </h4>

                                                <div className="bg-gray-50 rounded-2xl border border-gray-200 p-5">

                                                    <p className="text-gray-700 whitespace-pre-wrap leading-8">
                                                        {q.user_answer || "No answer submitted."}
                                                    </p>

                                                </div>

                                            </div>

                                            {/* AI Feedback */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-2">
                                                    AI Feedback
                                                </h4>

                                                <div className="bg-slate-50 border-slate-200 rounded-2xl border border-indigo-100 p-5">

                                                    <p className="text-gray-700 whitespace-pre-wrap leading-8">
                                                        {q.feedback}
                                                    </p>

                                                </div>

                                            </div>

                                            {/* Scores */}

                                            <div>

                                                <h4 className="text-sm uppercase tracking-wide text-gray-500 mb-6">
                                                    Scores
                                                </h4>

                                                <div className="space-y-6">

                                                    <ScoreRow
                                                        title="Technical"
                                                        score={q.technical_score}
                                                    />

                                                    <ScoreRow
                                                        title="Communication"
                                                        score={q.communication_score}
                                                    />

                                                    <ScoreRow
                                                        title="Speech"
                                                        score={q.speech_score}
                                                    />

                                                </div>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        );

                    })}

                </div>
                {/* Bottom Actions */}

                <div className="mt-12 flex flex-col sm:flex-row justify-end gap-4">

                    <button
                        onClick={() => navigate(`/roadmap/${feedback.roadmap_id}`)}
                        className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition"
                    >
                        <Home size={18} />
                        Back to Roadmap
                    </button>

                    <button
                        onClick={() => {handleStartInterview()}}
                        className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg hover:scale-[1.02] transition"
                    >
                        <RotateCcw size={18} />
                        Retake Interview
                    </button>

                </div>

            </div>

        </div>
    );
}
