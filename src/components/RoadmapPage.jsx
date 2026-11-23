import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";

function RoadmapPage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [roadmap, setRoadmap] = useState(null);
    const [currentStep, setCurrentStep] = useState(null);
    const [expandedStep, setExpandedStep] = useState(null);

    const [loading, setLoading] = useState(false);

    const handleStartInterview = async (stepNumber) => {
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
                    roadmap_id: id,
                    step_number: stepNumber
                })
            }
        );

        const data = await res.json();

        if (data.success) {
            navigate(`/interview/${data.session_id}`);
        }
    };

    useEffect(() => {

        fetch(
            `http://localhost:5000/roadmap/${id}`,
            {
                credentials: "include"
            }
        )
            .then(res => {
                if (!res.ok) {navigate("/")}
                return res.json()})
            .then(data => {
                setRoadmap(data.roadmap);
                setCurrentStep(data.current_step);
            });

    }, [id]);

    if (!roadmap) {
        return (
            <LoadingScreen title="Loading your roadmap..."></LoadingScreen>
        );
    }
    if (loading){
        return <LoadingScreen title="Preparing your interview..."></LoadingScreen>
    }

    return (

        <div className="min-h-screen bg-[#f5f5f4] px-6 py-28">

            <div className="max-w-6xl mx-auto">

                {/* Header */}

                <div
                    className="
                        bg-white
                        rounded-3xl
                        border
                        border-gray-200
                        p-8
                        shadow-sm
                    "
                >

                    <h1 className="text-4xl font-bold text-gray-800">
                        {roadmap.role}
                    </h1>

                    <p className="text-gray-500 mt-3">
                        Estimated Duration:
                        {" "}
                        {roadmap.estimated_total_duration}
                    </p>

                    <p className="text-gray-600 mt-4 leading-relaxed">
                        Follow the roadmap step-by-step. Complete interviews,
                        strengthen weak areas, and unlock advanced topics as
                        you progress.
                    </p>

                </div>

                {/* Steps */}

                <div className="mt-10 space-y-6">

                    {roadmap.roadmap.map((step) => (

                        <div
                            key={step.step_number}
                            className="
                                bg-white
                                rounded-3xl
                                border
                                border-gray-200
                                shadow-sm
                                overflow-hidden
                            "
                        >

                            {/* Step Header */}

                            <div
                                onClick={() =>
                                    setExpandedStep(
                                        expandedStep === step.step_number
                                            ? null
                                            : step.step_number
                                    )
                                }
                                className="
                                    p-8
                                    cursor-pointer
                                    hover:bg-gray-50
                                    transition
                                "
                            >

                                <div className="flex justify-between items-start">

                                    <div>

                                        <div
                                            className="
                                                text-sm
                                                font-medium
                                                text-indigo-600
                                            "
                                        >
                                            STEP {step.step_number}
                                        </div>

                                        <h2
                                            className="
                                                text-2xl
                                                font-semibold
                                                text-gray-800
                                                mt-1
                                            "
                                        >
                                            {step.title}
                                        </h2>

                                    </div>

                                    <div
                                        className="
                                            text-sm
                                            text-gray-500
                                        "
                                    >
                                        {step.estimated_duration}
                                    </div>

                                </div>

                                <p
                                    className="
                                        mt-4
                                        text-gray-600
                                        leading-relaxed
                                    "
                                >
                                    {step.objective}
                                </p>

                            </div>

                            {/* Expanded Content */}

                            {expandedStep === step.step_number && (

                                <div className="px-8 pb-8 border-t border-gray-100">

                                    {/* Topics */}

                                    <div className="mt-8">

                                        <h3
                                            className="
                                                text-lg
                                                font-semibold
                                                text-gray-800
                                            "
                                        >
                                            Topics
                                        </h3>

                                        <div className="mt-5 space-y-5">

                                            {step.topics.map((topic, idx) => (

                                                <div
                                                    key={idx}
                                                    className="
                                                        border
                                                        border-gray-200
                                                        rounded-2xl
                                                        p-5
                                                        bg-gray-50
                                                    "
                                                >

                                                    <div className="flex justify-between items-center">

                                                        <h4
                                                            className="
                                                                text-lg
                                                                font-semibold
                                                                text-gray-800
                                                            "
                                                        >
                                                            {topic.name}
                                                        </h4>

                                                        <span
                                                            className="
                                                                px-3
                                                                py-1
                                                                rounded-full
                                                                bg-indigo-100
                                                                text-indigo-700
                                                                text-sm
                                                            "
                                                        >
                                                            {
                                                                topic.language_used ||
                                                                "General"
                                                            }
                                                        </span>

                                                    </div>

                                                    {/* What To Study */}

                                                    <div className="mt-5">

                                                        <h5 className="font-medium text-gray-800">
                                                            What To Study
                                                        </h5>

                                                        <ul className="list-disc ml-6 mt-2 space-y-1 text-gray-600">

                                                            {topic.what_to_study?.map(
                                                                (item, i) => (
                                                                    <li key={i}>
                                                                        {item}
                                                                    </li>
                                                                )
                                                            )}

                                                        </ul>

                                                    </div>

                                                    {/* Key Concepts */}

                                                    <div className="mt-5">

                                                        <h5 className="font-medium text-gray-800">
                                                            Key Concepts
                                                        </h5>

                                                        <div className="flex flex-wrap gap-2 mt-3">

                                                            {topic.key_concepts?.map(
                                                                (concept, i) => (

                                                                    <span
                                                                        key={i}
                                                                        className="
                                                                            px-3
                                                                            py-1
                                                                            bg-indigo-50
                                                                            text-indigo-700
                                                                            rounded-full
                                                                            text-sm
                                                                        "
                                                                    >
                                                                        {concept}
                                                                    </span>

                                                                )
                                                            )}

                                                        </div>

                                                    </div>

                                                    {/* Common Mistakes */}

                                                    <div className="mt-5">

                                                        <h5 className="font-medium text-gray-800">
                                                            Common Mistakes
                                                        </h5>

                                                        <ul className="list-disc ml-6 mt-2 space-y-1 text-gray-600">

                                                            {topic.common_mistakes?.map(
                                                                (mistake, i) => (
                                                                    <li key={i}>
                                                                        {mistake}
                                                                    </li>
                                                                )
                                                            )}

                                                        </ul>

                                                    </div>

                                                    {/* Interview Focus */}

                                                    <div className="mt-5">

                                                        <h5 className="font-medium text-gray-800">
                                                            Interview Focus
                                                        </h5>

                                                        <div className="flex flex-wrap gap-2 mt-3">

                                                            {topic.interview_focus?.map(
                                                                (focus, i) => (

                                                                    <span
                                                                        key={i}
                                                                        className="
                                                                            px-3
                                                                            py-1
                                                                            bg-green-50
                                                                            text-green-700
                                                                            rounded-full
                                                                            text-sm
                                                                        "
                                                                    >
                                                                        {focus}
                                                                    </span>

                                                                )
                                                            )}

                                                        </div>

                                                    </div>

                                                </div>

                                            ))}

                                        </div>

                                    </div>

                                    {/* Evaluation */}

                                    <div className="mt-8">

                                        <h3 className="text-lg font-semibold text-gray-800">
                                            Evaluation Dimensions
                                        </h3>

                                        <div className="flex flex-wrap gap-2 mt-4">

                                            {step.evaluation_dimensions?.map(
                                                (dimension, idx) => (

                                                    <span
                                                        key={idx}
                                                        className="
                                                            px-3
                                                            py-1
                                                            bg-purple-50
                                                            text-purple-700
                                                            rounded-full
                                                            text-sm
                                                        "
                                                    >
                                                        {dimension}
                                                    </span>

                                                )
                                            )}

                                        </div>

                                    </div>

                                    {/* Coding Round */}

                                    <div className="mt-8">

                                        <h3 className="text-lg font-semibold text-gray-800">
                                            Coding Round Policy
                                        </h3>

                                        <div className="mt-3 text-gray-600">

                                            Applicable:
                                            {" "}
                                            <span className="font-medium">
                                                {
                                                    step.coding_round_policy?.applicable
                                                        ? "Yes"
                                                        : "No"
                                                }
                                            </span>

                                        </div>

                                        {step.coding_round_policy?.applicable && (

                                            <>

                                                <div className="mt-2 text-gray-600">

                                                    Difficulty:
                                                    {" "}
                                                    {
                                                        step.coding_round_policy
                                                            ?.recommended_difficulty
                                                    }

                                                </div>

                                                <div className="mt-4 flex flex-wrap gap-2">

                                                    {step.coding_round_policy
                                                        ?.evaluation_criteria?.map(
                                                            (item, idx) => (

                                                                <span
                                                                    key={idx}
                                                                    className="
                                                                        px-3
                                                                        py-1
                                                                        bg-yellow-50
                                                                        text-yellow-700
                                                                        rounded-full
                                                                        text-sm
                                                                    "
                                                                >
                                                                    {item}
                                                                </span>

                                                            )
                                                        )}

                                                </div>

                                            </>

                                        )}

                                    </div>

                                    {/* Completion */}

                                    <div className="mt-8">

                                        <h3 className="text-lg font-semibold text-gray-800">
                                            Completion Criteria
                                        </h3>

                                        <div className="mt-3">

                                            <span
                                                className="
                                                    inline-flex
                                                    px-4
                                                    py-2
                                                    bg-green-50
                                                    text-green-700
                                                    rounded-xl
                                                    text-sm
                                                    font-medium
                                                "
                                            >
                                                Passing Score:
                                                {" "}
                                                {step.passing_score}%
                                            </span>

                                        </div>

                                        <ul className="list-disc ml-6 mt-4 space-y-2 text-gray-600">

                                            {step.completion_requirements?.map(
                                                (item, idx) => (
                                                    <li key={idx}>
                                                        {item}
                                                    </li>
                                                )
                                            )}

                                        </ul>

                                    </div>

                                    {/* CTA */}

                                    <div className="mt-10 flex justify-end gap-3">

                                        <button
                                            onClick={() =>
                                                navigate("/past-interviews", {
                                                    state: {
                                                        roadmapId: id,
                                                        stepNumber: step.step_number,
                                                    },
                                                })
                                            }
                                            className="px-6 py-3 border border-gray-300 bg-white text-gray-700 rounded-xl hover:bg-gray-50 transition"
                                        >
                                            Past Interviews
                                        </button>
                                        
                                        {step.step_number <= currentStep ? (
                                            <button
                                                onClick={() => handleStartInterview(step.step_number)}
                                                className="
                                                    px-6
                                                    py-3
                                                    bg-indigo-600
                                                    text-white
                                                    rounded-xl
                                                    hover:bg-indigo-700
                                                    transition
                                                "
                                            >
                                                Start Interview
                                            </button>) : (
                                            <button
                                                className="
                                                    px-6
                                                    py-3
                                                    bg-indigo-600
                                                    text-white
                                                    rounded-xl
                                                    hover:bg-indigo-700
                                                    transition
                                                "
                                                disabled
                                            >
                                                🔒 Locked
                                            </button>
                                        )}


                                    </div>

                                </div>

                            )}

                        </div>

                    ))}

                </div>

            </div>

        </div>
    );
}

export default RoadmapPage;