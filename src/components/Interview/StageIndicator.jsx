function StageIndicator({ stage }) {

    const stages = {

        preparing: {
            emoji: "🤖",
            title: "Preparing Next Question",
            subtitle: "Generating your next interview question..."
        },

        speaking: {
            emoji: "🔊",
            title: "Question Reading",
            subtitle: "Listen carefully to the interviewer."
        },

        thinking: {
            emoji: "🧠",
            title: "Thinking Time",
            subtitle: "Take a moment to organize your answer."
        },

        answering: {
            emoji: "🎤",
            title: "Recording",
            subtitle: "Speak naturally and confidently."
        },

        processing: {
            emoji: "⚙️",
            title: "Processing Response",
            subtitle: "Saving your answer..."
        }

    };

    const current =
        stages[stage] ||
        stages.preparing;

    return (

        <div
            className="
                bg-white
                rounded-2xl
                border
                border-gray-200
                shadow-sm
                p-6
                text-center
            "
        >

            <div className="text-5xl">

                {current.emoji}

            </div>

            <h2
                className="
                    mt-4
                    text-xl
                    font-semibold
                    text-gray-800
                "
            >
                {current.title}
            </h2>

            <p
                className="
                    mt-2
                    text-gray-500
                "
            >
                {current.subtitle}
            </p>

        </div>

    );

}

export default StageIndicator;