import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, PlayCircle } from "lucide-react";
import { apiFetch } from "../api";
import LoadingScreen from "./LoadingScreen";

const BOXES = [
  ["resume", "Your resume", "Paste your education, skills and projects..."],
  ["job_description", "Job description", "Paste the internship or job posting..."],
];

export default function ResumeMock() {
  const navigate = useNavigate();
  const [text, setText] = useState({ resume: "", job_description: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const start = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/mock-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(text),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      navigate(`/interview/${data.session_id}`);
    } catch (startError) {
      setError(startError.message || "Could not start the interview.");
      setLoading(false);
    }
  };

  if (loading) return <LoadingScreen title="Writing your interview questions..." />;

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <FileText className="text-indigo-500" /> Resume Mock
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ten questions about your own projects and the role you want. Fill in one box or both.
          </p>
        </header>

        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          This text is sent to Google&apos;s AI to write the questions. Persona does not save it.
          Remove your phone number, address and other personal details first.
        </p>

        <form onSubmit={start} className="space-y-4">
          {BOXES.map(([key, label, placeholder]) => (
            <label key={key} className="block space-y-1.5">
              <span className="text-sm font-semibold">{label}</span>
              <textarea
                rows={9}
                maxLength={8000}
                value={text[key]}
                onChange={(event) => setText({ ...text, [key]: event.target.value })}
                placeholder={placeholder}
                className="w-full resize-y rounded-2xl border border-slate-300 bg-white p-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900"
              />
              <span className="block text-right text-xs text-slate-400">{text[key].length}/8000</span>
            </label>
          ))}

          {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <PlayCircle size={16} /> Start mock interview
          </button>
        </form>
      </div>
    </div>
  );
}
