import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import { useNavigate } from "react-router-dom";

function Feedback(props) {
    const navigate = useNavigate();
    const { sessionId } = useParams();

    const [feedback, setFeedback] = useState([]);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        async function loadFeedback() {      
            try {
                const res = await fetch(
                    `http://localhost:5000/feedback/${sessionId}`,
                    {
                        credentials: "include"
                    }
                );

                if (!res.ok) {
                    navigate("/");
                    return;
                }

                const data = await res.json();
                setFeedback(data);
            }
            catch (err) {
                console.error(err);
                navigate("/");
            }
            finally {
                setLoading(false);
            }
        }

        loadFeedback();
    }, [sessionId]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-xl">
                Loading feedback...
            </div>
        );
    }

    const averageScore =
        feedback.length > 0
            ? (
                  feedback.reduce(
                      (acc, item) => acc + item.score,
                      0
                  ) / feedback.length
              ).toFixed(1)
            : 0;

    return (
        <div className="min-h-screen bg-[#f5f5f4] px-6 py-24">

            {/* Header */}
            <div className="max-w-4xl mx-auto mb-14">

                <p className="text-sm tracking-wide uppercase text-neutral-400 mb-3">
                    AI Interview Review
                </p>

                <h1 className="text-4xl font-semibold tracking-tight text-neutral-800">
                    Interview Feedback
                </h1>

                <p className="text-neutral-500 mt-3 text-lg">
                    Session #{sessionId}
                </p>

            </div>

            {/* Overall Score */}
            <div className="max-w-4xl mx-auto mb-10">

                <div className="bg-white border border-neutral-200 rounded-2xl px-8 py-7">

                    <div className="flex items-center justify-between">

                        <div>

                            <p className="text-sm text-neutral-400 mb-2">
                                Overall Performance
                            </p>

                            <h2 className="text-2xl font-semibold text-neutral-800">
                                Average Interview Score
                            </h2>

                        </div>

                        <div
                            className="
                                w-20
                                h-20
                                rounded-full
                                border
                                border-neutral-200
                                flex
                                items-center
                                justify-center
                                text-2xl
                                font-semibold
                                text-neutral-800
                                bg-neutral-50
                            "
                        >
                            {averageScore}
                        </div>

                    </div>

                </div>

            </div>

            {/* Questions */}
            <div className="max-w-4xl mx-auto space-y-6">

                {feedback.map((item, index) => (

                    <div
                        key={index}
                        className="
                            bg-white
                            border
                            border-neutral-200
                            rounded-2xl
                            overflow-hidden
                        "
                    >

                        {/* Question */}
                        <div className="px-8 py-7 border-b border-neutral-100">

                            <div className="flex items-start justify-between gap-6">

                                <div className="flex-1">

                                    <p className="text-sm text-neutral-400 mb-3">
                                        Question {index + 1}
                                    </p>

                                    <h2 className="text-xl leading-8 font-medium text-neutral-800">
                                        {item.question}
                                    </h2>

                                </div>

                                <div
                                    className="
                                        min-w-[64px]
                                        h-16
                                        rounded-xl
                                        bg-neutral-100
                                        flex
                                        items-center
                                        justify-center
                                        text-lg
                                        font-semibold
                                        text-neutral-700
                                    "
                                >
                                    {item.score}/5
                                </div>

                            </div>

                        </div>

                        {/* User Answer */}
                        <div className="px-8 py-6 border-b border-neutral-100">

                            <h3 className="font-medium text-neutral-800 mb-3">
                                Your Answer
                            </h3>

                            <p className="text-neutral-600 whitespace-pre-wrap">
                                {item.answer || "No answer provided"}
                            </p>

                        </div>

                        {/* Feedback */}
                        <div className="px-8 py-7">

                            <h3 className="text-lg font-medium text-neutral-800 mb-5">
                                Feedback
                            </h3>

                            <div
                                className="
                                    prose
                                    max-w-none
                                    prose-headings:text-neutral-800
                                    prose-p:text-neutral-600
                                    prose-strong:text-neutral-800
                                    prose-li:text-neutral-600
                                "
                            >
                                <ReactMarkdown>
                                    {item.markdown_feedback}
                                </ReactMarkdown>
                            </div>

                        </div>

                    </div>

                ))}

            </div>

        </div>
    );
}

export default Feedback;