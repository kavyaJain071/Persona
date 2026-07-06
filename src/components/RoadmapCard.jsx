import { useNavigate } from "react-router-dom";
import {
    Code2,
    Brain,
    Database,
    Monitor,
    Bot
} from "lucide-react";

function RoadmapCard({ roadmap }) {

    const navigate = useNavigate();

    const iconMap = {
        Code2,
        Brain,
        Database,
        Monitor,
        Bot
    };
    const Icon = iconMap[roadmap.icon] || Bot;

    return (
        <div
            className="
                bg-white
                rounded-3xl
                border
                border-gray-200
                p-6
                shadow-sm
                hover:shadow-xl
                hover:-translate-y-1
                transition-all
                duration-300
            "
        >

            <div className="flex gap-4 items-center">

                <div className="
                    w-14 h-14
                    rounded-xl
                    bg-gradient-to-br
                    from-indigo-500
                    to-indigo-700
                    flex items-center justify-center
                    text-white
                ">
                    <Icon size={28} />
                </div>

                <div>

                    <h3 className="text-lg font-semibold text-gray-800">
                        {roadmap.role_title}
                    </h3>

                    <p className="text-sm text-gray-500">
                        Active Roadmap
                    </p>

                </div>

            </div>

            <button
                onClick={() =>
                    navigate(
                        `/roadmap/${roadmap.roadmap_id}`
                    )
                }
                className="
                    mt-6
                    w-full
                    py-3
                    bg-indigo-600
                    text-white
                    rounded-xl
                    hover:bg-indigo-700
                    transition
                "
            >
                Continue
            </button>

        </div>
    );
}

export default RoadmapCard;