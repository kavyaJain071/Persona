import { useNavigate } from "react-router-dom";
import useUser, { UserProvider } from "../context/UserContext";
import { useEffect, useState } from "react";

export default function LoginPage() {
    const navigate = useNavigate();

    const {userId, setUserId, userName, setUserName, admin, setAdmin} = useUser();

    useEffect(()=>{
        setUserId(-1);
        setUserName("");
        setAdmin(false);
        localStorage.setItem('userid', JSON.stringify(-1));
        localStorage.setItem('username', JSON.stringify(""));
        localStorage.setItem('admin', JSON.stringify(false));
    }, [])

    const [userNameTmp, setUserNameTmp] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleLogin = async () => {
        setError("");

        try {
            const res = await fetch("http://localhost:5000/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    userNameTmp,
                    password,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.message);
                return;
            }
            setUserId(data.user_id)
            setUserName(data.username)
            setAdmin(data.admin)

            localStorage.setItem('userid', JSON.stringify(data.user_id));
            localStorage.setItem('username', JSON.stringify(data.username));
            localStorage.setItem('admin', JSON.stringify(data.admin));

            navigate("/");
        } catch (err) {
            setError("Failed to connect to server");
        }   
    }

    

    return (
        <>
        <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center px-6">

            <div className="w-full max-w-5xl grid lg:grid-cols-[1fr_360px] gap-8 items-center">

                {/* Left Side */}
                <div className="hidden md:block max-w-md">

                    <div className="text-2xl font-bold text-blue-400 mb-5">
                        Persona
                    </div>

                    <h1 className="text-4xl font-bold leading-tight text-slate-800 mb-4">
                        Your AI Interview Partner
                    </h1>

                    <p className="text-sm leading-7 text-slate-600">
                        “Persona” is a crafted character or presence.
                        It reflects the idea of an interviewer that isn’t human
                        but feels like one — a voice shaped to guide,
                        challenge, and converse.
                    </p>

                </div>

                {/* Login Card */}
                <div
                    className="
                        w-full
                        max-w-[360px]
                        mx-auto
                        min-h-[460px]
                        rounded-[18px]
                        p-8
                        flex
                        flex-col
                        justify-center
                        text-slate-50
                        shadow-[0_14px_32px_rgba(37,99,235,0.25)]
                        bg-gradient-to-b
                        from-[#93c5fd]
                        to-[#2563eb]
                    "
                >

                    <h3 className="text-center text-xl font-semibold mb-2">
                        Welcome Back
                    </h3>

                    <p className="text-center text-sm text-blue-100 mb-8">
                        Log in to continue
                    </p>

                    <div className="space-y-4">

                        <input
                            type="text"
                            placeholder="Username"
                            value={userNameTmp}
                            onChange={(e) => setUserNameTmp(e.target.value)}
                            className="
                                w-full
                                px-4
                                py-3
                                rounded-xl
                                bg-slate-50
                                text-slate-800
                                outline-none
                                focus:ring-4
                                focus:ring-blue-200/30
                            "
                        />

                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="
                                w-full
                                px-4
                                py-3
                                rounded-xl
                                bg-slate-50
                                text-slate-800
                                outline-none
                                focus:ring-4
                                focus:ring-blue-200/30
                            "
                        />

                        <button
                            type="button"
                            onClick={handleLogin}
                            className="
                                w-full
                                py-3
                                rounded-xl
                                bg-blue-300
                                text-blue-900
                                font-semibold
                                hover:bg-blue-400
                                transition
                            "
                        >
                            Login
                        </button>

                    </div>

                    <div className="mt-7 text-center text-sm text-blue-100">
                        Don't have an account?{" "}
                        <span onClick={() => navigate("/register")} className="font-medium text-white cursor-pointer hover:underline">
                            Register
                        </span>
                    </div>

                </div>

            </div>

        </div>
        </>
    );
}