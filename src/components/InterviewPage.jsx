import { useEffect, useState } from "react"
import { QuestionsProvider } from "../context/QuestionsContext";
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { useParams, useNavigate } from "react-router-dom";

export default function InterviewPage(){
    const navigate = useNavigate();

    const { id } = useParams();

    const [micOn, setMicOn] = useState(true);
    const [questionList, setQuestionList] = useState([])
    const [currentQuestion, setCurrQuestion] = useState(-1);
    const [totalQuestions, setTotalQuestions] = useState(-1);
    const [interviewState, setInterviewState] = useState(0);
    const [isFirstRender, setFirstRender] = useState(true);

    const [answerList, setAnswerList] = useState([]);

    const {transcript, listening, resetTranscript, browserSupportsSpeechRecognition} = useSpeechRecognition();


    async function submitInterview() {
        let updatedAnswersList = [...answerList, transcript];
        setAnswerList((prev) => [...prev, transcript]);
        window.speechSynthesis.cancel();
        SpeechRecognition.stopListening();
        setInterviewState(0);
        setCurrQuestion(-1);
        setTotalQuestions(-1);

        const res = await fetch("http://localhost:5000/review", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ questionList, updatedAnswersList, id })
        });

        if (res.ok){
            const result = await res.json();
            navigate(`/feedback/${result.session_id}`)
        }

        setAnswerList([]);
        setQuestionList([]);
    }



    useEffect(()=>{
        if (isFirstRender){
            setFirstRender(false);
            return;
        }
        

        window.speechSynthesis.cancel();
        resetTranscript();

        const utterance = new SpeechSynthesisUtterance(questionList[currentQuestion]);
        window.speechSynthesis.speak(utterance);

        SpeechRecognition.startListening({ continuous: true })
    }, [currentQuestion]);

    useEffect(()=>{
        setTotalQuestions(questionList.length);
    },[questionList]);

    return(
    <QuestionsProvider value={{ questionList, totalQuestions, currentQuestion }} >
    <div className="pt-30 min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex flex-col items-center px-4 py-12">

    
    <div className="w-[80%] max-w-3xl p-8 bg-white/80 backdrop-blur-xl border-2 border-indigo-500 rounded-xl text-center text-xl font-medium text-gray-800 mb-4 shadow-sm">
    {
        (interviewState==0)?'Click start to start interview':(interviewState==1)?'Loading Questions':questionList[currentQuestion]
    }
    </div>

    
    <div className="flex flex-wrap justify-center gap-3 mb-4">
        <button className="px-4 py-2 rounded-lg font-semibold bg-green-500 text-white hover:bg-green-600 transition" onClick={()=>{
        (async function(){
            try{
                setInterviewState(1);
                let response = await fetch("http://localhost:5000/getquestion/" + id);
                let questions = await response.json();
                questions = questions.questions;
                questions = questions.split("<QSEP>")
                setInterviewState(2);
                setQuestionList(questions);
                setCurrQuestion(0);
                
                
            }
            catch(error){
                console.error('Error fetching data: ', error);
            }
            
        })();   
        }}>
        Start
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-sky-500 text-white hover:bg-sky-600 transition" onClick={()=>{setMicOn((prev)=>!prev)}}>
        🎙 Mic: {micOn?'ON':'OFF'}
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-indigo-500 text-white hover:bg-indigo-600 transition" onClick={()=>{
            if(currentQuestion===totalQuestions-1 && interviewState===2){
                submitInterview();
            }
            else if(interviewState===2){
                setAnswerList((prev) => [...prev, transcript]);
                setCurrQuestion((prev)=>{
                    return prev+1;
                });
            }
        }}>
        Next
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-red-500 text-white hover:bg-red-600 transition" onClick={()=>{
            submitInterview();
        }}>
        End
        </button>
    </div>

    <div className={`w-[80%] max-w-3xl ${micOn?'hidden':'mt-4'} `}>
        <p className="text-red-600 font-semibold mb-2">
        ⌨️ Type your answer below
        </p>
    </div>

    <div className="mt-3 w-[80%] max-w-3xl min-h-[140px] p-4 border-2 border-dashed border-gray-300 rounded-xl bg-white/80 backdrop-blur-xl text-gray-500 italic">
        {
            (interviewState==2)?transcript:'What you speak will appear here…'
        }
    </div>

    


    {/* Loading Overlay */}
    <div className="fixed inset-0 bg-black/60 text-white text-xl flex items-center justify-center z-50 hidden">
        Submitting your interview, please wait...
    </div>

    </div>
    </QuestionsProvider>
    )
}