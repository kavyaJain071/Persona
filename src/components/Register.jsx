import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Register() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        setError("");
        setLoading(true);

        try {
            const res = await fetch("http://localhost:5000/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    username,
                    password,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.message);
                return;
            }

            // Registration successful
            navigate("/login");
        } catch (err) {
            setError("Failed to connect to server");
        } finally {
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
                        Create Your Account
                    </h1>

                    <p className="text-sm leading-7 text-slate-600">
                        Join Persona and start practicing interviews with
                        an AI interviewer designed to help you improve
                        confidence, communication, and problem solving.
                    </p>

                </div>

                {/* Register Card */}
                <div
                    className="
                        w-full
                        max-w-[360px]
                        mx-auto
                        min-h-[500px]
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
                        Create Account
                    </h3>

                    <p className="text-center text-sm text-blue-100 mb-8">
                        Register to get started
                    </p>

                    <div className="space-y-4">

                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="
                                w-full
                                px-4
                                py-3
                                rounded-xl
                                bg-slate-50
                                text-slate-800
                                outline-none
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
                            "
                        />

                        {error && (
                            <p className="text-red-200 text-sm text-center">
                                {error}
                            </p>
                        )}

                        <button
                            type="button"
                            onClick={handleRegister}
                            disabled={loading}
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
                            {loading ? "Registering..." : "Register"}
                        </button>

                    </div>

                    <div className="mt-7 text-center text-sm text-blue-100">
                        Already have an account?{" "}
                        <span
                            onClick={() => navigate("/login")}
                            className="font-medium text-white cursor-pointer hover:underline"
                        >
                            Login
                        </span>
                    </div>

                </div>
            </div>
        </div>
    );
}