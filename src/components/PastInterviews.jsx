import {
    CheckCircle2,
    XCircle,
    ChevronRight,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function PastInterviews() {

    const navigate = useNavigate();

    const roadmapId = location.state?.roadmapId ?? -1;
    const stepNumber = location.state?.stepNumber ?? -1;

    const [loading, setLoading] = useState(true);
    const [interviews, setInterviews] = useState([]);

    useEffect(() => {

        async function fetchInterviews() {

            const res = await fetch(
                "http://localhost:5000/past-interviews",
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        roadmap_id: -1,
                        roadmap_step_id: -1,
                    }),
                }
            );

            const data = await res.json();

            if (res.ok) {
                setInterviews(data.past_interviews);
            }

            setLoading(false);
        }

        fetchInterviews();

    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center text-gray-500">
                Loading...
            </div>
        );
    }

    return (

        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-28 pb-16">

            <div className="max-w-5xl mx-auto px-6">

                {/* Heading */}

                <div className="mb-10">

                    <h1 className="text-4xl font-semibold text-gray-800">
                        Past Interviews
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Review all your completed interview sessions.
                    </p>

                </div>

                {/* Empty State */}

                {interviews.length === 0 && (

                    <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg p-12 text-center">

                        <h2 className="text-2xl font-semibold text-gray-800">
                            No Interviews Yet
                        </h2>

                        <p className="mt-3 text-gray-500">
                            Complete your first interview to see your reports here.
                        </p>

                    </div>

                )}

                {/* Cards */}

                <div className="space-y-6">

                    {interviews.map((interview) => (

                        <div
                            key={interview.id}
                            onClick={() => navigate(`/feedback/${interview.id}`)}
                            className="cursor-pointer bg-white/70 backdrop-blur-xl border border-gray-200 rounded-2xl shadow p-5 hover:border-indigo-300 hover:shadow-lg transition"
                        >

                            <div className="flex justify-between items-start">

                                <div>
                                    <h2 className="text-lg font-semibold text-gray-800">
                                        {interview.roadmap_title}
                                    </h2>

                                    <p className="text-sm text-gray-500 mt-1">
                                        Step {interview.step_number}
                                    </p>
                                </div>

                                {interview.passed ? (
                                    <span className="text-sm px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-700">
                                        Passed
                                    </span>
                                ) : (
                                    <span className="text-sm px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700">
                                        Failed
                                    </span>
                                )}

                            </div>

                            <div className="flex flex-wrap gap-5 mt-5 text-sm text-gray-600">

                                <span>
                                    <span className="font-medium text-gray-800">
                                        Overall
                                    </span>{" "}
                                    {interview.overall_score}
                                </span>

                                <span>
                                    <span className="font-medium text-gray-800">
                                        Technical
                                    </span>{" "}
                                    {interview.technical_score}
                                </span>

                                <span>
                                    <span className="font-medium text-gray-800">
                                        Comm.
                                    </span>{" "}
                                    {interview.communication_score}
                                </span>

                                <span>
                                    <span className="font-medium text-gray-800">
                                        Speech
                                    </span>{" "}
                                    {interview.speech_score}
                                </span>

                            </div>

                            <div className="flex justify-between items-center mt-5">

                                <span className="text-xs text-gray-400">
                                    {new Date(interview.created_at).toLocaleDateString()}
                                </span>

                                <span className="text-sm font-medium text-indigo-600">
                                    View Report →
                                </span>

                            </div>

                        </div>

                    ))}

                </div>

            </div>

        </div>

    );
}

function ScoreCard({ title, score }) {

    return (

        <div className="rounded-2xl border border-gray-200 bg-white/60 p-5 text-center">

            <p className="text-sm text-gray-500">

                {title}

            </p>

            <h3 className="text-3xl font-bold text-gray-800 mt-2">

                {score}

            </h3>

        </div>

    );

}