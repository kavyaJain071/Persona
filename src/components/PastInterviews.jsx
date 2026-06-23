import { useEffect, useState } from "react";
import PastInterviewCard from "./PastInterviewCard";

function PastInterviews() {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetch(
            "http://localhost:5000/past-interviews",
            {
                credentials: "include"
            }
        )
            .then((res) => res.json())
            .then((data) => setInterviews(data))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                Loading...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f5f5f4] px-6 py-24">

            <div className="max-w-7xl mx-auto mb-14">

                <p className="text-sm tracking-wide uppercase text-neutral-400 mb-3">
                    Interview History
                </p>

                <h1 className="text-4xl font-semibold tracking-tight text-neutral-800">
                    Past Interviews
                </h1>

                <p className="text-neutral-500 mt-3 text-lg">
                    Review your previous interview sessions
                    and track your improvement over time.
                </p>

            </div>

            {interviews.length === 0 ? (
                <div className="max-w-4xl mx-auto">

                    <div
                        className="
                            bg-white
                            border
                            border-neutral-200
                            rounded-2xl
                            p-12
                            text-center
                        "
                    >
                        <div className="text-5xl mb-4">
                            🎯
                        </div>

                        <h2 className="text-xl font-medium text-neutral-800">
                            No interviews yet
                        </h2>

                        <p className="text-neutral-500 mt-2">
                            Complete your first AI interview
                            to see results here.
                        </p>
                    </div>

                </div>
            ) : (
                <div
                    className="
                        max-w-7xl
                        mx-auto
                        grid
                        grid-cols-1
                        md:grid-cols-2
                        xl:grid-cols-3
                        gap-8
                    "
                >
                    {interviews.map((interview) => (
                        <PastInterviewCard
                            key={interview.session_id}
                            interview={interview}
                        />
                    ))}
                </div>
            )}

        </div>
    );
}

export default PastInterviews;