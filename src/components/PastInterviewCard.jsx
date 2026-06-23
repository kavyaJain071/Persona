import { useNavigate } from "react-router-dom";

function PastInterviewCard({ interview }) {
    const navigate = useNavigate();

    const percentage =
        (interview.score / interview.max_score) * 100;

    return (
        <div
            className="
                bg-white
                border border-neutral-200
                rounded-2xl
                p-6
                hover:shadow-lg
                transition
            "
        >
            <div className="flex justify-between items-start">

                <div>

                    <h3 className="text-lg font-semibold text-neutral-800">
                        {interview.title}
                    </h3>

                    <p className="text-sm text-neutral-500 mt-1">
                        {interview.date} • {interview.time}
                    </p>

                </div>

                <div
                    className="
                        px-3 py-1
                        rounded-full
                        bg-indigo-50
                        text-indigo-600
                        text-xs
                    "
                >
                    {interview.level}
                </div>

            </div>

            <div className="mt-4 flex gap-2">

                <span
                    className="
                        px-3 py-1
                        rounded-full
                        bg-purple-50
                        text-purple-600
                        text-xs
                    "
                >
                    {interview.category}
                </span>

            </div>

            <div className="mt-6">

                <div className="flex justify-between mb-2">

                    <span className="text-sm text-neutral-500">
                        Performance
                    </span>

                    <span className="font-medium">
                        {interview.score}/{interview.max_score}
                    </span>

                </div>

                <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">

                    <div
                        className="
                            h-full
                            bg-indigo-600
                            rounded-full
                        "
                        style={{
                            width: `${percentage}%`
                        }}
                    />

                </div>

            </div>

            <div className="mt-6 flex justify-end">

                <button
                    onClick={() =>
                        navigate(
                            `/feedback/${interview.session_id}`
                        )
                    }
                    className="
                        px-4 py-2
                        bg-indigo-600
                        text-white
                        rounded-lg
                        hover:bg-indigo-700
                    "
                >
                    View Feedback
                </button>

            </div>

        </div>
    );
}

export default PastInterviewCard;