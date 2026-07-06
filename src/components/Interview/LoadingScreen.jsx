function LoadingScreen({
    title = "Loading...",
    subtitle = "Please wait while we prepare everything."
}) {

    return (

        <div className="min-h-[500px] flex flex-col items-center justify-center">

            {/* Spinner */}

            <div
                className="
                    w-16
                    h-16
                    rounded-full
                    border-4
                    border-indigo-200
                    border-t-indigo-600
                    animate-spin
                "
            />

            {/* Title */}

            <h2
                className="
                    mt-8
                    text-2xl
                    font-semibold
                    text-gray-800
                "
            >
                {title}
            </h2>

            {/* Subtitle */}

            <p
                className="
                    mt-3
                    text-gray-500
                    text-center
                    max-w-md
                "
            >
                {subtitle}
            </p>

        </div>

    );

}

export default LoadingScreen;