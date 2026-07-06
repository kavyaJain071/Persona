function QuestionCard({ question, questionNumber }) {

    if (!question) return null;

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

            <div className="flex justify-between items-start">

                <div>

                    <span
                        className="
                            inline-block
                            px-4
                            py-1
                            rounded-full
                            bg-indigo-100
                            text-indigo-700
                            text-sm
                            font-semibold
                        "
                    >
                        💬 {question.question_type}
                    </span>

                    <h2
                        className="
                            mt-5
                            text-2xl
                            font-bold
                            text-gray-800
                        "
                    >
                        Question {questionNumber}
                    </h2>

                </div>

                <div className="text-right">

                    <div className="text-sm text-gray-500">

                        Difficulty

                    </div>

                    <div
                        className="
                            mt-1
                            font-semibold
                            text-indigo-600
                        "
                    >
                        {question.difficulty}
                    </div>

                </div>

            </div>

            {/* Information */}

            <div
                className="
                    mt-8
                    grid
                    md:grid-cols-2
                    gap-6
                "
            >

                <div>

                    <div
                        className="
                            text-sm
                            text-gray-500
                        "
                    >
                        Topic
                    </div>

                    <div
                        className="
                            mt-1
                            font-medium
                            text-gray-700
                        "
                    >
                        {question.topic}
                    </div>

                </div>

                <div>

                    <div
                        className="
                            text-sm
                            text-gray-500
                        "
                    >
                        Expected Answer Time
                    </div>

                    <div
                        className="
                            mt-1
                            font-medium
                            text-gray-700
                        "
                    >
                        {question.expected_time || "2-3 min"}
                    </div>

                </div>

            </div>

            {/* Divider */}

            <div className="border-t border-gray-200 my-8"></div>

            {/* Question */}

            <p
                className="
                    text-xl
                    leading-9
                    text-gray-800
                "
            >
                {question.question}
            </p>

        </div>

    );

}

export default QuestionCard;