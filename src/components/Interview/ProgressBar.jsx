function ProgressBar({
    currentQuestion,
    totalQuestions
}) {

    const progress =
        (currentQuestion / totalQuestions) * 100;

    return (

        <div className="mb-8">

            <div className="flex justify-between items-center mb-2">

                <span
                    className="
                        text-sm
                        font-medium
                        text-gray-600
                    "
                >
                    Question {currentQuestion} of {totalQuestions}
                </span>

                <span
                    className="
                        text-sm
                        font-semibold
                        text-indigo-600
                    "
                >
                    {Math.round(progress)}%
                </span>

            </div>

            <div
                className="
                    h-3
                    bg-gray-200
                    rounded-full
                    overflow-hidden
                "
            >

                <div
                    className="
                        h-full
                        bg-gradient-to-r
                        from-indigo-500
                        to-indigo-700
                        transition-all
                        duration-500
                    "
                    style={{
                        width: `${progress}%`
                    }}
                />

            </div>

        </div>

    );

}

export default ProgressBar;