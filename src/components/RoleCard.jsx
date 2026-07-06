import { useNavigate } from "react-router-dom";
import {
    Code2,
    Brain,
    Database,
    Monitor,
    Bot
} from "lucide-react";

function RoleCard({ role }) {
    const navigate = useNavigate();

    const iconMap = {
        Code2,
        Brain,
        Database,
        Monitor,
        Bot
    };
    const Icon = iconMap[role.icon] || Bot;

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
                    text-white
                ">
                    <Icon size={28} />
                </div>

                <div>
                    <h3 className="text-lg font-semibold text-gray-800">
                        {role.title}
                    </h3>

                    <p className="text-sm text-gray-500 mt-2 line-clamp-3">
                        {role.description}
                    </p>
                </div>

            </div>

            {/* Footer */}
            <div className="mt-8 flex justify-end">

                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/role/${role.id}`);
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
                    Explore Roadmap
                </button>

            </div>
        </div>
    );
}

export default RoleCard;