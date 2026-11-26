import { useEffect, useState } from "react";
import InterviewCard from "./InterviewCard";
import { useParams } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import useUser from "../context/UserContext";

function InterviewGrid() {
    const navigate = useNavigate();
    const [sessions, setSessions] = useState([])
    const { username } = useParams()
    const { userName, setUserName } = useUser();

    useEffect(()=>{
        if (!username){
            navigate(`/${userName}`)
        }
        else{
            if (username != userName){
                navigate("/login")
            }
        }
    }, [])

    useEffect(()=>{
        fetch("http://localhost:5000/api/sessions")
        .then((res) => res.json())
        .then((data) => setSessions(data));
    }, []);

    return (
        <div className="min-h-screen bg-[#f5f5f4] px-6 py-24">

            {/* Header */}
            <div className="max-w-7xl mx-auto mb-14">

                <h1 className="text-4xl font-semibold tracking-tight text-neutral-800">
                    Choose Your Role
                </h1>

                <p className="text-neutral-500 mt-3 text-lg">
                    Practice with AI-generated interview questions tailored
                    to your skill level and domain.
                </p>

            </div>

            {/* Grid */}
            <div className="max-w-7xl mx-auto">

                <div
                    className="
                        grid
                        grid-cols-1
                        md:grid-cols-2
                        xl:grid-cols-3
                        gap-8
                    "
                >
                    {sessions.map((session) => (
                        <InterviewCard
                            key={session.id}
                            session={session}
                        />
                    ))}
                </div>

            </div>

        </div>
    );
}

export default InterviewGrid;