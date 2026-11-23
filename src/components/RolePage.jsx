import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useUser from "../context/UserContext";
import LoadingScreen from "./LoadingScreen";

function RolePage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [loading, setLoading] = useState(false);

    const [role, setRole] = useState(null);
    const [mode, setMode] = useState("beginner");
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [topicLanguages, setTopicLanguages] = useState({});
    const [readyLevel, setReadyLevel] = useState("intermediate");

    const [beginnerTopics, setBeginnerTopics] = useState([]);
    const [individualTopics, setIndividualTopics] = useState([]);

    const handleContinue = async () => {
        setLoading(true);

        let payloadTopics = {};

        if (mode === "beginner") {

            topicLanguages.forEach((item) => {
                payloadTopics[item.topic] = item.language;
            });

        } else if (mode === "focus") {

            selectedTopics.forEach((topic) => {
                if (topicLanguages[topic]) {
                    payloadTopics[topic] = topicLanguages[topic];
                }
            });
        } else if (mode === "ready") {

            [...beginnerTopics, ...individualTopics].forEach(({ topic }) => {
                payloadTopics[topic] = null;
            });

        }

        const res = await fetch(
            "http://localhost:5000/generate-roadmap",
            {
                method: "POST",
                credentials: "include",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    role_id: role.id,
                    mode,
                    topics: payloadTopics
                })
            }
        );

        const data = await res.json();

        if (data.success) {
            navigate(`/roadmap/${data.roadmap_id}`);
        }
    };

    useEffect(() => {

        const fetchRole = async () => {

            try {

                const res = await fetch(
                    `http://localhost:5000/role/${id}`
                );

                const data = await res.json();

                setRole(data);
                let tmp1 = data.beginner_topics
                    .split("|")
                    .map((item) => {

                        const [topic, languages] =
                            item.split(":");

                        return {
                            topic: topic.trim(),
                            languages:
                                languages && languages.length > 0
                                    ? languages
                                        .split(",")
                                        .map(l => l.trim())
                                    : []
                        };
                    })
                let tmp2 = data.individual_topics
                    .split("|")
                    .map((item) => {

                        const [topic, languages] =
                            item.split(":");

                        return {
                            topic: topic.trim(),
                            languages:
                                languages && languages.length > 0
                                    ? languages
                                        .split(",")
                                        .map(l => l.trim())
                                    : []
                        };
                    })

                setBeginnerTopics(tmp1);
                setIndividualTopics(tmp2);

                setTopicLanguages(
                    tmp1.map(
                        ({ topic, languages }) => ({
                            topic,
                            language:
                                languages.length > 0
                                    ? languages[0]
                                    : null
                        })
                    )
                );

            } catch (err) {

                console.error(err);

            }

        };

        fetchRole();

    }, [id]);

    const toggleTopic = (topic) => {

        const topicData = individualTopics.find(
            (t) => t.topic === topic
        );

        setSelectedTopics((prev) => {

            if (prev.includes(topic)) {

                setTopicLanguages((langs) => {
                    const copy = { ...langs };
                    delete copy[topic];
                    return copy;
                });

                return prev.filter((t) => t !== topic);
            }

            if (
                topicData &&
                topicData.languages.length > 0
            ) {
                setTopicLanguages((langs) => ({
                    ...langs,
                    [topic]: topicData.languages[0]
                }));
            }

            return [...prev, topic];
        });
    };

    if (!role) {
        return (
            <LoadingScreen />
        );
    }

    if (loading){
        return <LoadingScreen title="Preparing your Roadmap..."></LoadingScreen>;
    }

    return (
        <div className="min-h-screen bg-[#f5f5f4] px-6 py-28">

            <div className="max-w-5xl mx-auto">

                {/* Header */}

                <div
                    className="
                        bg-white
                        rounded-3xl
                        border border-gray-200
                        p-8
                        shadow-sm
                    "
                >
                    <h1 className="text-4xl font-semibold text-gray-800">
                        {role.title}
                    </h1>

                    <p
                        className="
                            mt-5
                            text-gray-600
                            leading-relaxed
                        "
                    >
                        {role.description}
                    </p>
                </div>

                {/* Mode Selection */}

                <div
                    className="
                        mt-8
                        bg-white
                        rounded-3xl
                        border border-gray-200
                        p-8
                        shadow-sm
                    "
                >
                    <h2 className="text-2xl font-semibold text-gray-800">
                        How would you like to prepare?
                    </h2>

                    <div className="mt-6 space-y-4">

                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="radio"
                                checked={mode === "beginner"}
                                onChange={() => {
                                    setMode("beginner");
                                    setTopicLanguages(
                                        beginnerTopics.map(
                                            ({ topic, languages }) => ({
                                                topic,
                                                language:
                                                    languages.length > 0
                                                        ? languages[0]
                                                        : null
                                            })
                                        )
                                    );

                                }}
                            />

                            <span className="text-gray-700">
                                Beginning My Preparation
                            </span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="radio"
                                checked={mode === "focus"}
                                onChange={() => {
                                    setMode("focus");
                                    setTopicLanguages([]);
                                }}
                            />

                            <span className="text-gray-700">
                                I Want To Focus On Some Specific Areas
                            </span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer">
                            <input
                                type="radio"
                                checked={mode === "ready"}
                                onChange={() => setMode("ready")}
                            />

                            <span className="text-gray-700">
                                Interview Ready
                            </span>
                        </label>

                    </div>
                </div>

                {/* Dynamic Content */}

                <div
                    className="
                        mt-8
                        bg-white
                        rounded-3xl
                        border border-gray-200
                        p-8
                        shadow-sm
                    "
                >

                    {/* BEGINNER */}

                    {mode === "beginner" && (
                        <>
                            <h3 className="text-xl font-semibold text-gray-800">
                                Beginner Roadmap
                            </h3>

                            <p className="text-gray-500 mt-2">
                                Complete all foundational topics before moving to advanced interviews.
                            </p>

                            <div className="mt-6 space-y-5">

                                {beginnerTopics.map(({ topic, languages }) => (
                                    <div
                                        key={topic}
                                        className="
                                            border
                                            border-gray-200
                                            rounded-xl
                                            p-4
                                        "
                                    >
                                        <label
                                            className="
                                                flex
                                                items-center
                                                gap-3
                                            "
                                        >
                                            <input
                                                type="checkbox"
                                                checked
                                                disabled
                                            />

                                            <span className="font-medium">
                                                {topic}
                                            </span>
                                        </label>

                                        {languages.length > 0 && (
                                            <div className="mt-4 ml-7">

                                                <p className="text-sm text-gray-500 mb-2">
                                                    Programming Language
                                                </p>

                                                <select
                                                    className="
                                                        border
                                                        border-gray-300
                                                        rounded-lg
                                                        px-3
                                                        py-2
                                                        text-sm
                                                    "
                                                    defaultValue={languages[0]}
                                                    onChange={(e)=>setTopicLanguages((prev)=>prev.map((t=>t.topic==topic?{topic: topic, language: e.target.value}:t)))}
                                                >
                                                    {languages.map((lang) => (
                                                        <option
                                                            key={lang}
                                                            value={lang}
                                                        >
                                                            {lang}
                                                        </option>
                                                    ))}
                                                </select>

                                            </div>
                                        )}
                                    </div>
                                ))}

                            </div>
                        </>
                    )}

                    {/* FOCUS */}

                    {mode === "focus" && (
                        <>
                            <h3 className="text-xl font-semibold text-gray-800">
                                Select Topics
                            </h3>

                            <p className="text-gray-500 mt-2">
                                Choose one or more topics and select the programming language
                                you want to practice with.
                            </p>

                            <div className="mt-6 space-y-5">

                                {individualTopics.map(
                                    ({ topic, languages }) => (
                                        <div
                                            key={topic}
                                            className="
                                                border
                                                border-gray-200
                                                rounded-xl
                                                p-4
                                            "
                                        >
                                            <label
                                                className="
                                                    flex
                                                    items-center
                                                    gap-3
                                                    cursor-pointer
                                                "
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={selectedTopics.includes(topic)}
                                                    onChange={() =>
                                                        toggleTopic(topic)
                                                    }
                                                />

                                                <span className="font-medium">
                                                    {topic}
                                                </span>
                                            </label>

                                            {selectedTopics.includes(topic) &&
                                                languages.length > 0 && (
                                                    <div className="mt-4 ml-7">

                                                        <p className="text-sm text-gray-500 mb-3">
                                                            Programming Language
                                                        </p>

                                                        <select
                                                            className="
                                                                border
                                                                border-gray-300
                                                                rounded-lg
                                                                px-3
                                                                py-2
                                                                text-sm
                                                            "
                                                            value={
                                                                topicLanguages[topic] ||
                                                                languages[0]
                                                            }
                                                            onChange={(e) =>
                                                                setTopicLanguages(
                                                                    (prev) => ({
                                                                        ...prev,
                                                                        [topic]:
                                                                            e.target.value
                                                                    })
                                                                )
                                                            }
                                                        >
                                                            {languages.map((lang) => (
                                                                <option
                                                                    key={lang}
                                                                    value={lang}
                                                                >
                                                                    {lang}
                                                                </option>
                                                            ))}
                                                        </select>

                                                    </div>
                                                )}
                                        </div>
                                    )
                                )}

                            </div>
                        </>
                    )}
                    {/* READY */}

                    {mode === "ready" && (
                        <>
                            <h3 className="text-xl font-semibold text-gray-800">
                                Interview Ready Mode
                            </h3>

                            <p className="text-gray-500 mt-2">
                                Take mixed-topic interviews at your target difficulty.
                            </p>

                            <div className="mt-6 space-y-4">

                                <label className="flex gap-3 items-center">
                                    <input
                                        type="radio"
                                        checked={
                                            readyLevel ===
                                            "intermediate"
                                        }
                                        onChange={() =>
                                            setReadyLevel(
                                                "intermediate"
                                            )
                                        }
                                    />

                                    Intermediate
                                </label>

                                <label className="flex gap-3 items-center">
                                    <input
                                        type="radio"
                                        checked={
                                            readyLevel ===
                                            "advanced"
                                        }
                                        onChange={() =>
                                            setReadyLevel(
                                                "advanced"
                                            )
                                        }
                                    />

                                    Advanced
                                </label>

                            </div>
                        </>
                    )}

                </div>

                {/* CTA */}

                <div className="mt-8 flex justify-end">

                    <button onClick={handleContinue}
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
                        Continue
                    </button>

                </div>

            </div>

        </div>
    );
}

export default RolePage;