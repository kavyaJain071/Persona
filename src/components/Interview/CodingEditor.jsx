import { useState, useEffect } from "react";

function CodingEditor({ maxDuration, onSubmit }) {

    const [timeLeft, setTimeLeft] = useState(maxDuration);

    const [language, setLanguage] = useState("cpp");

    const [code, setCode] = useState("");

    const [recording, setRecording] = useState(false);

    useEffect(() => {

        if (!recording) return;

        const interval = setInterval(() => {

            setTimeLeft(prev => {

                if (prev <= 1) {

                    finishRecording();

                    return 0;

                }

                return prev - 1;

            });

        }, 1000);

        return () => clearInterval(interval);

    }, [recording]);

    function handleSubmit() {

        onSubmit({

            transcript: null,

            speech_metrics: null,

            code,

            language

        });

    }

    return (

        <div
            className="
                bg-white
                rounded-3xl
                border
                border-gray-200
                shadow-sm
                p-8
            "
        >

            {/* Header */}

            <div className="flex justify-between items-center">

                <div>

                    <h2 className="text-2xl font-bold text-gray-800">

                        💻 Coding Round

                    </h2>

                    <p className="mt-2 text-gray-500">

                        Write your solution below.

                    </p>

                </div>

                <select

                    value={language}

                    onChange={(e) =>
                        setLanguage(e.target.value)
                    }

                    className="
                        border
                        border-gray-300
                        rounded-xl
                        px-4
                        py-2
                        focus:outline-none
                        focus:ring-2
                        focus:ring-indigo-500
                    "

                >

                    <option value="cpp">C++</option>

                    <option value="java">Java</option>

                    <option value="python">Python</option>

                    <option value="javascript">JavaScript</option>

                </select>

            </div>

            {/* Code */}

            <textarea

                value={code}

                onChange={(e) =>
                    setCode(e.target.value)
                }

                rows={18}

                spellCheck={false}

                placeholder="Write your solution here..."

                className="
                    mt-8
                    w-full
                    rounded-2xl
                    border
                    border-gray-300
                    p-5
                    font-mono
                    text-sm
                    resize-none
                    focus:outline-none
                    focus:ring-2
                    focus:ring-indigo-500
                "

            />

            {/* Footer */}

            <div className="mt-8 flex justify-end">

                <button

                    onClick={handleSubmit}

                    className="
                        px-6
                        py-3
                        bg-indigo-600
                        hover:bg-indigo-700
                        rounded-xl
                        text-white
                        transition
                    "

                >

                    Submit Solution

                </button>

            </div>

        </div>

    );

}

export default CodingEditor;