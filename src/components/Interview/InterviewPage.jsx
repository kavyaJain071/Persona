import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";

import useInterview from "./useInterview";

import LoadingScreen from "./LoadingScreen";
import StageIndicator from "./StageIndicator";
import InterviewHeader from "./InterviewHeader";
import ProgressBar from "./ProgressBar";
import QuestionCard from "./QuestionCard";
import ThinkingTimer from "./ThinkingTimer";
import VoiceRecorder from "./VoiceRecorder";
import CodingEditor from "./CodingEditor";

function InterviewPage() {

    const { sessionId } = useParams();

    const navigate = useNavigate();

    const {

        loading,

        stage,

        question,

        questionNumber,

        totalQuestions,

        beginQuestion,

        startAnswering,

        submitAnswer,

        STAGES

    } = useInterview(sessionId);

    //--------------------------------------------------
    // Automatically read question
    //--------------------------------------------------

    useEffect(() => {

        if (stage === STAGES.PREPARING && question) {

            const timeout = setTimeout(() => {

                beginQuestion();

            }, 600);

            return () => clearTimeout(timeout);

        }

    }, [stage, question]);

    //--------------------------------------------------
    // Finished Interview
    //--------------------------------------------------

    useEffect(() => {

        if (stage === STAGES.FINISHED) {

            navigate(`/feedback/${sessionId}`);

        }

    }, [stage]);

    //--------------------------------------------------

    if (loading) {

        return (

            <LoadingScreen

                title="Preparing Interview"

                subtitle="Loading your personalized interview."

            />

        );

    }

    //--------------------------------------------------

    return (

        <div className="min-h-screen bg-[#f5f5f4] py-20 px-6">

            <div className="max-w-5xl mx-auto">

                <InterviewHeader

                    role="Software Developer"

                    stepTitle={question.topic}

                    currentQuestion={questionNumber}

                    totalQuestions={totalQuestions}

                />

                <ProgressBar

                    currentQuestion={questionNumber}

                    totalQuestions={totalQuestions}

                />

                <StageIndicator

                    stage={stage}

                />

                <div className="mt-8">

                    <QuestionCard

                        question={question}

                        questionNumber={questionNumber}

                    />

                </div>

                <div className="mt-8">

                    {

                        stage === STAGES.THINKING &&

                        (

                            <ThinkingTimer
                                seconds={
                                    question.thinking_time
                                }
                                onFinish={startAnswering}
                            />

                        )

                    }

                    {

                        stage === STAGES.ANSWERING &&

                        (

                            question.question_type === "coding"

                                ?

                                <CodingEditor
                                    maxDuration={question.time_limit}
                                    onSubmit={submitAnswer}

                                />

                                :

                                <VoiceRecorder
                                    maxDuration={question.time_limit}
                                    onFinish={submitAnswer}

                                />

                        )

                    }

                    {

                        stage === STAGES.PROCESSING &&

                        (

                            <LoadingScreen

                                title="Processing Answer"

                                subtitle="Saving your response..."

                            />

                        )

                    }

                </div>

            </div>

        </div>

    );

}

export default InterviewPage;