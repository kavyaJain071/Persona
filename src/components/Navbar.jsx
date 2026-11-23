import { useState } from "react";
import { UserProvider } from "../context/UserContext";
import { useNavigate } from "react-router-dom";
import useUser from "../context/UserContext";
import LoadingScreen from "./LoadingScreen";

function Navbar({ isLoggingOut, setIsLoggingOut }){
    const navigate = useNavigate();
    const { userName, setUserName } = useUser();

    const handleLogout = async () => {
        setIsLoggingOut(true);
       
        const res = await fetch(
            "http://localhost:5000/logout",
            {
            method: "POST",
            credentials: "include"
            }
        );

        const data = await res.json();

        if (data.success) {
            setUserName("");
            navigate("/login");
            setIsLoggingOut(false);
        }
        else{
            setIsLoggingOut(false);
        }
    };

    return(
        <>
        
        
        <div className="fixed top-0 left-0 w-full z-50 flex justify-between items-center px-8 py-4 bg-white/80 backdrop-blur-xl border-b border-gray-200">

            <div onClick={()=>{navigate("/")}} className="cursor-pointer text-2xl font-bold text-gray-800">
                Persona
            </div>

            <div className="relative group">
                
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white font-bold cursor-pointer select-none">
                {userName[0]}
                </div>

                {/* Dropdown */}
                <div className="absolute right-0 top-14 w-44 bg-white/90 backdrop-blur-xl border border-gray-200 rounded-lg shadow-xl opacity-0 invisible translate-y-[-6px] transition-all duration-200 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 z-50 p-1">

                    <button className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition">
                        🌓 Toggle Theme
                    </button>

                    <button onClick={()=>{navigate("/past-interviews")}} className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition">
                        📁 Past Interviews
                    </button>

                    <button onClick={handleLogout} className="w-full text-left px-3 py-2 rounded-md text-sm text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 transition">
                        🚪 Logout
                    </button>

                </div>
            </div>

        </div>
        
        </>
    )
}

export default Navbar;