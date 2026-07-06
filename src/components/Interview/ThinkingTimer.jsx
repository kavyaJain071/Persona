import { useEffect, useMemo, useState } from "react";
import tips from "./tips";

function ThinkingTimer({ seconds = 15, onFinish }) {

    const [timeLeft, setTimeLeft] = useState(seconds);

    // Pick one random tip for this thinking session
    const tip = useMemo(() => {
        return tips[Math.floor(Math.random() * tips.length)];
    }, []);

    useEffect(() => {

        setTimeLeft(seconds);

        const interval = setInterval(() => {

            setTimeLeft(prev => {

                if (prev <= 1) {

                    clearInterval(interval);

                    return 0;
                }

                return prev - 1;

            });

        }, 1000);

        return () => clearInterval(interval);

    }, [seconds]);

    useEffect(() => {
        if (timeLeft === 0 && onFinish) {
            onFinish();
        }
    }, [timeLeft, onFinish]);

    return (

        <div
            className="
                bg-white
                rounded-3xl
                border
                border-gray-200
                shadow-sm
                p-10
            "
        >

            {/* Title */}

            <div className="text-center">

                <div className="text-5xl">
                    🧠
                </div>

                <h2
                    className="
                        mt-5
                        text-3xl
                        font-bold
                        text-gray-800
                    "
                >
                    Thinking Time
                </h2>

            </div>

            {/* Timer */}

            <div
                className="
                    mt-10
                    text-center
                "
            >

                <div
                    className={`
                        text-7xl
                        font-bold
                        ${
                            timeLeft <= 3
                                ? "text-red-500 animate-pulse"
                                : "text-indigo-600"
                        }
                    `}
                >
                    {timeLeft}
                </div>

                <p
                    className="
                        mt-3
                        text-gray-500
                    "
                >
                    seconds remaining
                </p>

            </div>

            {/* Tip */}

            <div
                className="
                    mt-10
                    rounded-2xl
                    bg-indigo-50
                    border
                    border-indigo-100
                    p-6
                "
            >

                <h3
                    className="
                        text-lg
                        font-semibold
                        text-indigo-700
                    "
                >
                    💡 Interview Tip
                </h3>

                <p
                    className="
                        mt-3
                        text-gray-700
                        leading-7
                    "
                >
                    {tip}
                </p>

            </div>

            {/* Footer */}

            <div
                className="
                    mt-8
                    text-center
                    text-gray-500
                "
            >
                Recording will start automatically when the timer ends.
            </div>

        </div>

    );

}

export default ThinkingTimer;