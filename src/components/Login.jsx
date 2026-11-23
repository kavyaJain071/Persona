import { useNavigate } from "react-router-dom";
import useUser from "../context/UserContext";
import { useState } from "react";

export default function LoginPage() {
    const navigate = useNavigate();

    const { userName, setUserName } = useUser();

    const [userNameTmp, setUserNameTmp] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault(); // Prevent page refresh
        setError("");
        setLoading(true);

        try {
            const res = await fetch("http://localhost:5000/login", {
                credentials: "include",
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

            setUserName(data.username);
            navigate("/");
        } catch (err) {
            setError("Failed to connect to server");
        }
        finally{
            setLoading(false);
        }
    };

    return (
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

                    <form onSubmit={handleLogin} className="space-y-4">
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

                        {error && (
                            <p className="text-red-200 text-sm text-center">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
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
                            {loading ? "Logging in..." : "Login"}
                        </button>
                    </form>

                    <div className="mt-7 text-center text-sm text-blue-100">
                        Don't have an account?{" "}
                        <span
                            onClick={() => navigate("/register")}
                            className="font-medium text-white cursor-pointer hover:underline"
                        >
                            Register
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}