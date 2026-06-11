import { useNavigate } from "react-router-dom";

function InterviewCard({ session }) {
    const navigate = useNavigate();
    
    return (
        <div
            className="
                bg-white
                rounded-2xl
                border border-gray-200
                p-6
                shadow-sm
                hover:shadow-xl
                hover:-translate-y-1
                transition-all
                duration-300
                cursor-pointer
            "
        >
            {/* Header */}
            <div className="flex gap-4 items-start">
                <div className="
                    w-14 h-14
                    rounded-xl
                    bg-gradient-to-br
                    from-indigo-500
                    to-indigo-700
                    flex items-center justify-center
                    text-white text-2xl
                ">
                    🚀
                </div>

                <div>
                    <h3 className="text-lg font-semibold text-gray-800">
                        {session.title}
                    </h3>

                    <p className="text-sm text-gray-500 mt-1">
                        {session.description}
                    </p>
                </div>
            </div>

            {/* Metadata */}
            <div className="flex flex-wrap gap-2 mt-5">
                <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs">
                    🧠 {session.level}
                </span>

                <span className="px-3 py-1 bg-purple-50 text-purple-600 rounded-full text-xs">
                    📂 {session.category}
                </span>

                <span className="px-3 py-1 bg-yellow-50 text-yellow-700 rounded-full text-xs">
                    ⭐ {session.rating}
                </span>

                <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs">
                    ❓ {session.question_count} Questions
                </span>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mt-5">
                {session.tags.split(",").map((tag, idx) => (
                    <span
                        key={idx}
                        className="text-sm text-gray-500"
                    >
                        #{tag.trim()}
                    </span>
                ))}
            </div>

            {/* Footer */}
            <div className="mt-6 flex justify-between items-center">
                <span className="text-sm text-gray-400">
                    Ready when you are
                </span>

                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/interview/${session.id}`);
                    }}
                    className="
                        px-4 py-2
                        bg-indigo-600
                        text-white
                        rounded-lg
                        hover:bg-indigo-700
                        transition
                    "
                >
                    Start Interview
                </button>
            </div>
        </div>
    );
}

export default InterviewCard;