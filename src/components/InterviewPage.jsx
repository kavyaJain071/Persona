import { Clock3, Lightbulb, Mic, Code2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";

export default function InterviewPage() {
    const navigate = useNavigate();
    const { id } = useParams();

    const [quesChange, setQuesChange] = useState(0);

    const savedTranscript = useRef("");
    const [currentTranscript, setCurrentTranscript] = useState("");

    const [questionId, setQuestionId] = useState(0);
    const [question, setQuestion] = useState("Abhi ruko..");
    const [prepTime, setPrepTime] = useState(0);
    const [maxTime, setMaxTime] = useState(0);
    const [hint, setHint] = useState("Bhut kaam ki chiz hai");
    const [ans, setAns] = useState("Your answer here...");

    const [state, setState] = useState(null);
    const [timeLeft, setTimeLeft] = useState(-1);

    const [activeTab, setActiveTab] = useState("transcript");
    const [code, setCode] = useState("");

    function getState(){
        if (state === "loading"){
            return "Loading Question";
        }
        else if(state === "preparing"){
            return "Prep Time";
        }
        else if (state === "answering"){
            return "Listening";
        }
        else if (state === "submitting"){
            return "Submitting...";
        }
    }

    function speak(text){
        return new Promise((resolve)=>{
            const utterance = new SpeechSynthesisUtterance(text);

            utterance.onend = ()=>{
                resolve();
            }

            window.speechSynthesis.speak(utterance);
        })
    }

    useEffect(()=>{
        setCurrentTranscript("");
        savedTranscript.current = "";
        setAns("");
        
        setState("loading");
        async function fetchQuestionDetails(){
            const res = await fetch(`http://localhost:5000/fetch_interview/${id}/current`);
            const data = await res.json();

            if (res.ok){
                console.log(data)
                setQuestionId(data.question["id"]);
                setQuestion(data.question["question"]);
                setPrepTime(data.question["thinking_time"]);
                setMaxTime(data.question["time_limit"]);
                setState("preparing");
            }
        }
        fetchQuestionDetails();
    }, [quesChange]);


    useEffect(()=>{
        if (state==="loading"){
            setQuestion("");
            setTimeLeft("-");
        }
        else if (state === "preparing"){
            let timer;
            async function tmp(){
                setTimeLeft(prepTime);
                await speak(question);
                timer = setInterval(()=>{
                    setTimeLeft((prev)=>{
                        if (prev>0){
                            return prev-1;
                        }
                        else{
                            setState("answering");
                            return 0;
                        }
                    })
                }, 1000);
            }
            tmp();
            return ()=>{
                clearInterval(timer);
            }
        }
        else if (state === "answering"){
            let timer;
            let isIntentionallyStopped = false;
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition){
                const recognition = new SpeechRecognition();

                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.lang = 'en-US';

                recognition.start();

                let liveText;
                recognition.onresult = (event) => {
                    liveText = '';
                    for (let i = 0; i < event.results.length; i++) {
                        liveText += event.results[i][0].transcript;
                    }

                    setAns(savedTranscript.current + liveText);

                    setCurrentTranscript(liveText);
                };

                recognition.onend = () => {
                    if (liveText){
                        savedTranscript.current += liveText + " ";
                    }
                    
                    setCurrentTranscript('');

                    if (!isIntentionallyStopped) {
                        try {
                            recognition.start();
                        } catch (e) {
                            console.error(e);
                        }
                    }
                };

                recognition.onerror = (event) => {
                    console.log("Error type:", event.error);
                }

                setTimeLeft(maxTime);
                timer = setInterval(()=>{
                    setTimeLeft((prev)=>{
                        if (prev>0){
                            return prev-1;
                        }
                        else{
                            isIntentionallyStopped = true;
                            recognition.stop();
                            setState("submitting");
                            return 0;
                        }
                    })
                }, 1000)
            }

            return ()=>{
                clearInterval(timer);
            }
        }

        else if (state==="submitting"){
            async function tmp() {
                const res = await fetch(`http://localhost:5000/interview/${id}/answer`, {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        question_id: questionId,
                        transcript: `${ans}\n\n${code}`,
                        language: "English",
                    })
                })

                const data = await res.json();

                if (data["finished"]){
                    navigate(`/feedback/${id}`);
                    console.log("Interview Finished");
                }               
                else{
                    setQuesChange((prev)=>prev+1);
                }
            }
            tmp();
        }
    }, [state])

    return (
        <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white pt-28 pb-10">
            <div className="max-w-5xl mx-auto px-6">

                {/* Question */}
                <div className="rounded-3xl bg-white/70 backdrop-blur-xl border border-gray-200 shadow-lg p-10 text-center mb-8">

                    <p className="text-3xl text-gray-600 leading-relaxed text-lg">
                        {question}
                    </p>

                </div>

                {/* Info Cards */}
                <div className="grid grid-cols-[1fr_3fr_1fr] gap-5 mb-8">

                    <div className="bg-white/70 backdrop-blur-xl rounded-2xl border border-gray-200 shadow p-5">
                        <p className="text-gray-500 text-sm">
                            {getState()}
                        </p>
                    </div>

                    <div className="bg-white/70 backdrop-blur-xl rounded-2xl border border-gray-200 shadow p-5">
                        <p className="text-gray-500 text-sm">
                            {hint}
                        </p>
                    </div>

                    <div className="bg-white/70 backdrop-blur-xl rounded-2xl border border-gray-200 shadow p-5">
                        <p className="text-gray-500 text-sm">
                            Time Left {timeLeft}s
                        </p>
                    </div>

                </div>

                {/* Transcript */}
                <div className="bg-white/70 backdrop-blur-xl border border-gray-200 rounded-3xl shadow-lg overflow-hidden mb-8">

                    {/* Header */}
                    <div className="flex border-b border-gray-200">

                        <button
                            onClick={() => setActiveTab("transcript")}
                            className={`px-6 py-4 transition font-medium ${
                                activeTab === "transcript"
                                    ? "text-indigo-600 border-b-2 border-indigo-600"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                        >
                            🎤 Transcript
                        </button>

                        <button
                            onClick={() => setActiveTab("editor")}
                            className={`px-6 py-4 transition font-medium ${
                                activeTab === "editor"
                                    ? "text-indigo-600 border-b-2 border-indigo-600"
                                    : "text-gray-500 hover:text-gray-700"
                            }`}
                        >
                            💻 Code
                        </button>

                    </div>

                    {/* Content */}
                    <div className="p-6 min-h-[350px]">

                        {activeTab === "transcript" ? (

                            <div className="text-lg leading-8 text-gray-700">
                                {ans}
                            </div>

                        ) : (

                            <Editor
                                height="320px"
                                value={code}
                                onChange={(value) => setCode(value || "")}
                                theme="vs-light"
                            />

                        )}

                    </div>

                </div>

                {/* Bottom Buttons */}
                <div className="flex justify-between">

                    <button className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 transition">

                        <Code2 size={18} />

                        Switch to Editor

                    </button>

                    <button onClick={()=>{setTimeLeft(0)}} className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 text-white font-medium shadow-lg hover:scale-[1.02] transition">

                        Next Question →

                    </button>

                </div>

            </div>
        </div>
    );
}