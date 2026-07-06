function InterviewHeader({

    role,

    stepTitle,

    currentQuestion,

    totalQuestions

}) {

    return (

        <div className="mb-10">

            <div className="flex justify-between items-start">

                <div>

                    <h1
                        className="
                            text-3xl
                            font-bold
                            text-gray-800
                        "
                    >
                        {role}
                    </h1>

                    <p
                        className="
                            mt-2
                            text-gray-500
                        "
                    >
                        {stepTitle}
                    </p>

                </div>

                <div
                    className="
                        px-5
                        py-3
                        rounded-xl
                        bg-indigo-50
                        text-indigo-700
                        font-semibold
                    "
                >
                    {currentQuestion}/{totalQuestions}
                </div>

            </div>

        </div>

    );

}

export default InterviewHeader;