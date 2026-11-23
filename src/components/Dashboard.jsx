import { useEffect, useState } from "react";
import RoleGrid from "./RoleGrid";
import useUser from "../context/UserContext";
import RoadmapCard from "./RoadmapCard";
import Navbar from "./Navbar";

function Dashboard() {

    const { userId, userName } = useUser();

    const [roadmaps, setRoadmaps] = useState([]);

    useEffect(() => {
        fetch(
            "http://localhost:5000/roadmaps",
            {
                credentials: "include",
            }
        )
            .then(res => res.json())
            .then(data => {
                setRoadmaps(data);
            });

    }, [userId]);

    return (

        <div className="min-h-screen bg-[#f5f5f4] px-6 py-28">

            <div className="max-w-7xl mx-auto">

                {/* Welcome Section */}

                <h1
                    className="
                        text-4xl
                        font-semibold
                        text-gray-800
                    "
                >
                    Welcome Back, {userName} 👋
                </h1>

                <p
                    className="
                        mt-3
                        text-lg
                        text-gray-500
                    "
                >
                    Continue your interview preparation journey.
                </p>

                {/* Ongoing Roadmaps */}

                <div className="mt-14">

                    <h2
                        className="
                            text-2xl
                            font-semibold
                            text-gray-800
                            mb-6
                        "
                    >
                        Ongoing Roadmaps
                    </h2>

                    {roadmaps.length === 0 ? (

                        <div
                            className="
                                bg-white
                                rounded-3xl
                                border
                                border-gray-200
                                p-10
                                text-center
                            "
                        >

                            <h3
                                className="
                                    text-xl
                                    font-semibold
                                    text-gray-800
                                "
                            >
                                No Roadmaps Yet
                            </h3>

                            <p
                                className="
                                    mt-3
                                    text-gray-500
                                "
                            >
                                Start your first role roadmap to begin preparing for interviews.
                            </p>

                        </div>

                    ) : (

                        <div
                            className="
                                grid
                                grid-cols-1
                                md:grid-cols-2
                                xl:grid-cols-3
                                gap-8
                            "
                        >

                            {roadmaps.map((roadmap) => (

                                <RoadmapCard
                                    key={roadmap.roadmap_id}
                                    roadmap={roadmap}
                                />

                            ))}

                        </div>

                    )}

                </div>

                {/* Divider */}

                <div className="mt-20">

                    <div className="flex items-center gap-4">

                        <div className="flex-1 h-px bg-gray-300" />

                        <span
                            className="
                                text-xs
                                uppercase
                                tracking-[0.25em]
                                text-gray-400
                                font-medium
                            "
                        >
                            Explore
                        </span>

                        <div className="flex-1 h-px bg-gray-300" />

                    </div>

                </div>

                {/* Explore Roles */}

                <div className="mt-16">

                    <h2
                        className="
                            text-3xl
                            font-semibold
                            text-gray-800
                        "
                    >
                        Explore New Roles
                    </h2>

                    <p
                        className="
                            mt-3
                            text-lg
                            text-gray-500
                            max-w-3xl
                        "
                    >
                        Discover new career paths and generate AI-powered
                        personalized preparation roadmaps tailored to your
                        interview goals.
                    </p>

                </div>

                {/* Embedded Role Grid */}

                <div className="mt-10">

                    <RoleGrid embedded={true} />

                </div>

            </div>

        </div>

    );
}

export default Dashboard;