import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import LoadingScreen from "./Interview/LoadingScreen";

function FeedbackPage() {

    const { sessionId } = useParams();

    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);

    const [feedback, setFeedback] = useState(null);

    const [expandedQuestion, setExpandedQuestion] = useState(null);

    //-------------------------------------------------------
    // Load Feedback
    //-------------------------------------------------------

    useEffect(() => {

        async function loadFeedback() {

            try {

                const res = await fetch(

                    `http://localhost:5000/interview/${sessionId}/feedback`,

                    {

                        credentials: "include"

                    }

                );

                const data = await res.json();

                if (data.success) {

                    setFeedback(data);

                }

                else {

                    alert("Unable to load feedback.");

                }

            }

            catch (err) {

                console.log(err);

                alert("Something went wrong.");

            }

            finally {

                setLoading(false);

            }

        }

        loadFeedback();

    }, []);

    //-------------------------------------------------------

    if (loading) {

        return (

            <LoadingScreen

                title="Generating Feedback"

                subtitle="AI is evaluating your interview..."

            />

        );

    }

    //-------------------------------------------------------

    return (

        <div className="min-h-screen bg-[#f5f5f4] py-12 px-6">

            <div className="max-w-6xl mx-auto">

                {/* Header */}

                <div className="text-center">

                    <h1 className="text-5xl font-bold">

                        Interview Feedback

                    </h1>

                    <p className="text-gray-500 mt-3 text-lg">

                        Here's your personalized interview report.

                    </p>

                </div>

                {/* PASS / FAIL */}

                <div className="flex justify-center mt-8">

                    <div

                        className={`

                            px-8

                            py-3

                            rounded-full

                            text-white

                            font-semibold

                            text-lg

                            ${feedback.passed

                                ? "bg-green-600"

                                : "bg-red-600"}

                        `}

                    >

                        {

                            feedback.passed

                                ? "PASSED"

                                : "FAILED"

                        }

                    </div>

                </div>

                {/* Overall Score */}

                <div className="mt-12">

                    <div className="bg-white rounded-3xl shadow-lg p-10 border">

                        <div className="text-center">

                            <h2 className="text-xl font-semibold text-gray-500">

                                Overall Score

                            </h2>

                            <div className="mt-4 text-7xl font-bold text-indigo-600">

                                {Math.round(feedback.overall_score)}

                            </div>

                            <div className="mt-2 text-gray-500">

                                out of 100

                            </div>

                            <div className="mt-6">

                                {

                                    feedback.overall_score >= 90 ?

                                    <p className="text-green-600 font-semibold">

                                        Outstanding Interview Performance 🚀

                                    </p>

                                    :

                                    feedback.overall_score >= 75 ?

                                    <p className="text-green-600 font-semibold">

                                        Good Interview Performance 🎉

                                    </p>

                                    :

                                    feedback.overall_score >= 60 ?

                                    <p className="text-yellow-600 font-semibold">

                                        Decent Performance. More Practice Needed.

                                    </p>

                                    :

                                    <p className="text-red-600 font-semibold">

                                        Needs Significant Improvement.

                                    </p>

                                }

                            </div>

                        </div>

                    </div>

                </div>

                <div className="grid md:grid-cols-3 gap-6 mt-10">

                    <div className="bg-white rounded-2xl shadow p-8 border">

                        <h3 className="text-gray-500">

                            Technical

                        </h3>

                        <div className="text-5xl font-bold text-blue-600 mt-4">

                            {Math.round(feedback.technical_score)}

                        </div>

                        <div className="mt-5 h-3 bg-gray-200 rounded-full">

                            <div

                                className="bg-blue-600 h-3 rounded-full"

                                style={{

                                    width: `${feedback.technical_score}%`

                                }}

                            />

                        </div>

                    </div>

                    <div className="bg-white rounded-2xl shadow p-8 border">

                        <h3 className="text-gray-500">

                            Communication

                        </h3>

                        <div className="text-5xl font-bold text-green-600 mt-4">

                            {Math.round(feedback.communication_score)}

                        </div>

                        <div className="mt-5 h-3 bg-gray-200 rounded-full">

                            <div

                                className="bg-green-600 h-3 rounded-full"

                                style={{

                                    width: `${feedback.communication_score}%`

                                }}

                            />

                        </div>

                    </div>

                    <div className="bg-white rounded-2xl shadow p-8 border">

                        <h3 className="text-gray-500">

                            Speech

                        </h3>

                        <div className="text-5xl font-bold text-purple-600 mt-4">

                            {Math.round(feedback.speech_score)}

                        </div>

                        <div className="mt-5 h-3 bg-gray-200 rounded-full">

                            <div

                                className="bg-purple-600 h-3 rounded-full"

                                style={{

                                    width: `${feedback.speech_score}%`

                                }}

                            />

                        </div>

                    </div>

                </div>

                <div className="grid md:grid-cols-3 gap-6 mt-10">

                    {/* Strengths */}

                    <div className="bg-white rounded-2xl shadow-lg border p-6">

                        <h2 className="text-2xl font-bold text-green-600 mb-5">

                            💪 Strengths

                        </h2>

                        <div className="space-y-4">

                            {

                                feedback.strengths.map((item, index) => (

                                    <div
                                        key={index}
                                        className="flex items-start gap-3"
                                    >

                                        <span className="text-green-600 text-xl">

                                            ✓

                                        </span>

                                        <span className="text-gray-700">

                                            {item}

                                        </span>

                                    </div>

                                ))

                            }

                        </div>

                    </div>

                    {/* Weaknesses */}

                    <div className="bg-white rounded-2xl shadow-lg border p-6">

                        <h2 className="text-2xl font-bold text-red-600 mb-5">

                            🎯 Areas to Improve

                        </h2>

                        <div className="space-y-4">

                            {

                                feedback.weaknesses.map((item, index) => (

                                    <div
                                        key={index}
                                        className="flex items-start gap-3"
                                    >

                                        <span className="text-red-500 text-xl">

                                            •

                                        </span>

                                        <span className="text-gray-700">

                                            {item}

                                        </span>

                                    </div>

                                ))

                            }

                        </div>

                    </div>

                    {/* Recommendations */}

                    <div className="bg-white rounded-2xl shadow-lg border p-6">

                        <h2 className="text-2xl font-bold text-indigo-600 mb-5">

                            📚 Recommendations

                        </h2>

                        <div className="space-y-4">

                            {

                                feedback.recommendations.map((item, index) => (

                                    <div
                                        key={index}
                                        className="flex items-start gap-3"
                                    >

                                        <span className="text-indigo-600 text-xl">

                                            →

                                        </span>

                                        <span className="text-gray-700">

                                            {item}

                                        </span>

                                    </div>

                                ))

                            }

                        </div>

                    </div>

                </div>

                {/* Question-wise Feedback */}

                <div className="mt-12">

                    <h2 className="text-3xl font-bold mb-6">

                        Question Breakdown

                    </h2>

                    <div className="space-y-5">

                        {

                            feedback.questions.map((question) => (

                                <div

                                    key={question.order}

                                    className="bg-white rounded-2xl border shadow"

                                >

                                    {/* Header */}

                                    <button

                                        onClick={() =>

                                            setExpandedQuestion(

                                                expandedQuestion === question.order

                                                    ? null

                                                    : question.order

                                            )

                                        }

                                        className="w-full flex justify-between items-center px-6 py-5"

                                    >

                                        <div className="text-left">

                                            <h3 className="text-xl font-semibold">

                                                Question {question.order}

                                            </h3>

                                            <p className="text-gray-500 mt-1">

                                                {question.question}

                                            </p>

                                        </div>

                                        <div className="flex items-center gap-5">

                                            <div className="text-center">

                                                <div className="text-sm text-gray-500">

                                                    Technical

                                                </div>

                                                <div className="text-blue-600 font-bold">

                                                    {Math.round(question.technical_score)}

                                                </div>

                                            </div>

                                            <div className="text-center">

                                                <div className="text-sm text-gray-500">

                                                    Communication

                                                </div>

                                                <div className="text-green-600 font-bold">

                                                    {Math.round(question.communication_score)}

                                                </div>

                                            </div>

                                            <div className="text-center">

                                                <div className="text-sm text-gray-500">

                                                    Speech

                                                </div>

                                                <div className="text-purple-600 font-bold">

                                                    {Math.round(question.speech_score)}

                                                </div>

                                            </div>

                                            <div className="text-2xl">

                                                {

                                                    expandedQuestion === question.order

                                                        ? "▲"

                                                        : "▼"

                                                }

                                            </div>

                                        </div>

                                    </button>

                                    {/* Expanded */}

                                    {

                                        expandedQuestion === question.order &&

                                        (

                                            <div className="border-t px-6 py-6">

                                                <h4 className="font-semibold text-lg mb-3">

                                                    AI Feedback

                                                </h4>

                                                <p className="leading-8 text-gray-700">

                                                    {question.feedback}

                                                </p>

                                            </div>

                                        )

                                    }

                                </div>

                            ))

                        }

                    </div>

                </div>

                <div className="mt-16 mb-10">

                    <div className="bg-white rounded-3xl shadow-lg border p-10 text-center">

                        {

                            feedback.passed

                            ?

                            <>

                                <h2 className="text-4xl font-bold text-green-600">

                                    🎉 Congratulations!

                                </h2>

                                <p className="text-gray-600 mt-4 text-lg">

                                    You successfully cleared this interview.

                                    Keep building your skills by moving to the next roadmap step.

                                </p>

                                <div className="flex justify-center gap-5 mt-10">

                                    <button

                                        onClick={() => navigate("/roadmap")}

                                        className="

                                            px-8

                                            py-4

                                            rounded-xl

                                            bg-indigo-600

                                            hover:bg-indigo-700

                                            text-white

                                            font-semibold

                                        "

                                    >

                                        Continue Roadmap

                                    </button>

                                    <button

                                        onClick={() => navigate("/dashboard")}

                                        className="

                                            px-8

                                            py-4

                                            rounded-xl

                                            border

                                            font-semibold

                                        "

                                    >

                                        Dashboard

                                    </button>

                                </div>

                            </>

                            :

                            <>

                                <h2 className="text-4xl font-bold text-red-600">

                                    💪 Keep Practicing!

                                </h2>

                                <p className="text-gray-600 mt-4 text-lg">

                                    Don't worry! Every interview is a learning opportunity.

                                    Practice the recommendations above and try again.

                                </p>

                                <div className="flex justify-center gap-5 mt-10">

                                    <button

                                        onClick={() => navigate("/roadmap")}

                                        className="

                                            px-8

                                            py-4

                                            rounded-xl

                                            bg-indigo-600

                                            hover:bg-indigo-700

                                            text-white

                                            font-semibold

                                        "

                                    >

                                        Retry Interview

                                    </button>

                                    <button

                                        onClick={() => navigate("/dashboard")}

                                        className="

                                            px-8

                                            py-4

                                            rounded-xl

                                            border

                                            font-semibold

                                        "

                                    >

                                        Dashboard

                                    </button>

                                </div>

                            </>

                        }

                    </div>

                </div>

            </div>

        </div>

    );

}

export default FeedbackPage;