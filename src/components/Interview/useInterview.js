import { useCallback, useEffect, useState } from "react";

import {
    initializeSpeech,
    speak,
    stopSpeaking
} from "./InterviewSpeech";

export const STAGES = {
    LOADING: "loading",
    PREPARING: "preparing",
    SPEAKING: "speaking",
    THINKING: "thinking",
    ANSWERING: "answering",
    PROCESSING: "processing",
    FINISHED: "finished"
};

export default function useInterview(sessionId) {

    const [loading, setLoading] = useState(true);

    const [stage, setStage] = useState(STAGES.LOADING);

    const [question, setQuestion] = useState(null);

    const [questionNumber, setQuestionNumber] = useState(1);

    const [totalQuestions, setTotalQuestions] = useState(1);

    const [error, setError] = useState(null);

    //---------------------------------------------------------
    // Load current question
    //---------------------------------------------------------

    const loadCurrentQuestion = useCallback(async () => {

        try {

            setLoading(true);

            const res = await fetch(
                `http://localhost:5000/interview/${sessionId}/current`
            );

            if (!res.ok)
                throw new Error("Unable to fetch interview.");

            const data = await res.json();

            setQuestion(data.question);

            setQuestionNumber(data.question_number);

            setTotalQuestions(data.total_questions);

            setStage(STAGES.PREPARING);

        }

        catch (err) {

            console.error(err);

            setError(err.message);

        }

        finally {

            setLoading(false);

        }

    }, [sessionId]);

    //---------------------------------------------------------
    // Initialization
    //---------------------------------------------------------

    useEffect(() => {

        async function init() {

            await initializeSpeech();

            await loadCurrentQuestion();

        }

        init();

        return () => {

            stopSpeaking();

        };

    }, [loadCurrentQuestion]);

    //---------------------------------------------------------
    // Begin Question
    //---------------------------------------------------------

    function beginQuestion() {

        if (!question) return;

        setStage(STAGES.SPEAKING);

        speak(
            question.question,
            {
                onEnd() {
                    setStage(STAGES.THINKING);
                }
            }
        );

    }

    //---------------------------------------------------------
    // Thinking finished
    //---------------------------------------------------------

    function startAnswering() {

        setStage(STAGES.ANSWERING);

    }

    //---------------------------------------------------------
    // Submit Answer
    //---------------------------------------------------------

    async function submitAnswer(answerData) {

        try {

            setStage(STAGES.PROCESSING);

            const res = await fetch(

                `http://localhost:5000/interview/${sessionId}/answer`,

                {

                    method: "POST",

                    headers: {

                        "Content-Type": "application/json"

                    },

                    body: JSON.stringify({

                        question_id: question.id,

                        ...answerData

                    })

                }

            );

            if (!res.ok)
                throw new Error("Failed to submit answer.");

            const data = await res.json();

            //-------------------------------------------------
            // Interview finished
            //-------------------------------------------------

            if (data.finished) {

                setStage(STAGES.FINISHED);

                return data;

            }

            //-------------------------------------------------
            // Next Question
            //-------------------------------------------------

            setQuestion(data.next_question);

            setQuestionNumber(data.question_number);

            setTotalQuestions(data.total_questions);

            setStage(STAGES.PREPARING);

            return data;

        }

        catch (err) {

            console.error(err);

            setError(err.message);

            setStage(STAGES.ANSWERING);

        }

    }

    //---------------------------------------------------------
    // Public API
    //---------------------------------------------------------

    return {

        loading,

        error,

        stage,

        question,

        questionNumber,

        totalQuestions,

        beginQuestion,

        startAnswering,

        submitAnswer,

        setStage,

        STAGES

    };

}