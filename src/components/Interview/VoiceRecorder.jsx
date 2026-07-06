import { useEffect, useRef, useState } from "react";

function VoiceRecorder({ maxDuration, onFinish }) {

    const recognitionRef = useRef(null);
    const startTimeRef = useRef(null);

    const manuallyStopped = useRef(false);
    const submitted = useRef(false);
    const isRecognizing = useRef(false);

    const [timeLeft, setTimeLeft] = useState(maxDuration);
    const [recording, setRecording] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [duration, setDuration] = useState(0);

    //----------------------------------------------------
    // Reset for every new question
    //----------------------------------------------------

    useEffect(() => {
        setTranscript("");
        setDuration(0);
        setTimeLeft(maxDuration);

        submitted.current = false;
        manuallyStopped.current = false;

    }, [maxDuration]);

    //----------------------------------------------------
    // Countdown Timer
    //----------------------------------------------------

    useEffect(() => {

        if (!recording) return;

        const interval = setInterval(() => {

            setTimeLeft(prev => {

                if (prev <= 1) {

                    finishAnswer();

                    return 0;

                }

                return prev - 1;

            });

        }, 1000);

        return () => clearInterval(interval);

    }, [recording]);

    //----------------------------------------------------
    // Elapsed Time
    //----------------------------------------------------

    useEffect(() => {

        if (!recording) return;

        const interval = setInterval(() => {

            setDuration(

                Math.floor(

                    (Date.now() - startTimeRef.current) / 1000

                )

            );

        }, 1000);

        return () => clearInterval(interval);

    }, [recording]);

    //----------------------------------------------------
    // Speech Recognition
    //----------------------------------------------------

    useEffect(() => {
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {

            alert(
                "Speech Recognition is not supported in this browser."
            );

            return;

        }

        const recognition = new SpeechRecognition();

        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";

        recognition.onstart = () => {
            isRecognizing.current = true;

            startTimeRef.current = Date.now();

            setRecording(true);

        };

        recognition.onresult = (event) => {

            let text = "";

            for (let i = 0; i < event.results.length; i++) {

                text += event.results[i][0].transcript + " ";

            }

            setTranscript(text);

        };

        recognition.onerror = (event) => {

            console.log(event.error);

        };

        recognition.onend = () => {

            isRecognizing.current = false;

            setRecording(false);

            if (

                shouldRestart.current &&

                !manuallyStopped.current

            ) {

                setTimeout(() => {

                    if (!isRecognizing.current) {

                        try {

                            recognition.start();

                        }

                        catch {}

                    }

                }, 300);

            }

        };
        
        recognitionRef.current = recognition;

        recognition.start();

        return () => {

            manuallyStopped.current = true;

            recognition.stop();

        };

    }, []);

    //----------------------------------------------------
    // Finish Recording
    //----------------------------------------------------

    function finishAnswer() {

        if (submitted.current) return;

        submitted.current = true;

        manuallyStopped.current = true;

        recognitionRef.current?.stop();

        const words = transcript
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        const fillers = [
            "um",
            "uh",
            "like",
            "actually",
            "basically"
        ];

        let fillerCount = 0;

        words.forEach(word => {

            if (

                fillers.includes(word.toLowerCase())

            ) {

                fillerCount++;

            }

        });

        const minutes = duration / 60;

        const wpm =

            minutes > 0

                ? Math.round(words.length / minutes)

                : 0;

        onFinish({

            transcript,

            speech_metrics: {

                duration,

                words: words.length,

                wpm,

                fillerCount,

                averagePause: 0,

                responseDelay: 0

            },

            code: null,

            language: null

        });

    }

    //----------------------------------------------------

    return (

        <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm">

            <div className="flex justify-between items-center">

                <div>

                    <h2 className="text-2xl font-bold">

                        🎤 Recording Answer

                    </h2>

                    <p className="text-gray-500 mt-2">

                        Speak naturally. Recording will stop automatically when time expires.

                    </p>

                </div>

                <div className="text-right">

                    <div className="flex gap-2 items-center justify-end">

                        <div

                            className={`

                                w-3

                                h-3

                                rounded-full

                                ${recording

                                    ? "bg-red-500 animate-pulse"

                                    : "bg-gray-400"}

                            `}

                        />

                        <span>

                            {recording

                                ? "Recording"

                                : "Stopped"}

                        </span>

                    </div>

                    <div className="mt-3">

                        <div className="text-gray-500">

                            Elapsed: {duration}s

                        </div>

                        <div className="text-3xl font-bold text-red-600">

                            {timeLeft}s left

                        </div>

                    </div>

                </div>

            </div>

            <div className="mt-8">

                <h3 className="font-semibold mb-3">

                    Live Transcript

                </h3>

                <div

                    className="

                        min-h-[180px]

                        border

                        border-gray-200

                        rounded-xl

                        p-5

                        leading-8

                        text-gray-700

                        bg-gray-50

                    "

                >

                    {

                        transcript ||

                        "Listening..."

                    }

                </div>

            </div>

            <div className="mt-8 flex justify-end">

                <button

                    onClick={finishAnswer}

                    className="

                        px-6

                        py-3

                        rounded-xl

                        bg-indigo-600

                        hover:bg-indigo-700

                        text-white

                    "

                >

                    Finish Answer

                </button>

            </div>

        </div>

    );

}

export default VoiceRecorder;