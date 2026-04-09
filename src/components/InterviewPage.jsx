import { useState } from "react"

export default function InterviewPage(){
    const [micOn, setMicOn] = useState(true);
    return(
    <>
    <div className="pt-30 min-h-screen bg-gradient-to-br from-slate-50 to-indigo-50 flex flex-col items-center px-4 py-12">

    
    <div className="w-[80%] max-w-3xl p-8 bg-white/80 backdrop-blur-xl border-2 border-indigo-500 rounded-xl text-center text-xl font-medium text-gray-800 mb-4 shadow-sm">
        Click Start Interview
    </div>

    
    <div className="flex flex-wrap justify-center gap-3 mb-4">
        <button className="px-4 py-2 rounded-lg font-semibold bg-green-500 text-white hover:bg-green-600 transition">
        Start
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-sky-500 text-white hover:bg-sky-600 transition" onClick={()=>{setMicOn((prev)=>!prev)}}>
        🎙 Mic: {micOn?'ON':'OFF'}
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-indigo-500 text-white hover:bg-indigo-600 transition">
        Next
        </button>

        <button className="px-4 py-2 rounded-lg font-semibold bg-red-500 text-white hover:bg-red-600 transition">
        End
        </button>
    </div>

    <div className={`w-[80%] max-w-3xl ${micOn?'hidden':'mt-4'} `}>
        <p className="text-red-600 font-semibold mb-2">
        ⌨️ Type your answer below
        </p>
    </div>

    <div className="mt-3 w-[80%] max-w-3xl min-h-[140px] p-4 border-2 border-dashed border-gray-300 rounded-xl bg-white/80 backdrop-blur-xl text-gray-500 italic">
        What you speak will appear here…
    </div>

    


    {/* Loading Overlay */}
    <div className="fixed inset-0 bg-black/60 text-white text-xl flex items-center justify-center z-50 hidden">
        Submitting your interview, please wait...
    </div>

    </div>
    </>
    )
}