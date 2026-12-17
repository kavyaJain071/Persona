import {
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Calendar,
  Sparkles,
  ArrowRight,
  FolderClock,
  Cpu,
  MessageSquare,
  Mic,
  Award,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";
import { apiFetch } from "../api";

export default function PastInterviews() {
  const navigate = useNavigate();
  const location = useLocation();

  const roadmapId = location.state?.roadmapId ?? -1;
  const stepNumber = location.state?.stepNumber ?? -1;

  const [loading, setLoading] = useState(true);
  const [interviews, setInterviews] = useState([]);
  const [error, setError] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // "all" | "passed" | "failed"

  useEffect(() => {
    async function fetchInterviews() {
      try {
        const res = await apiFetch("/past-interviews", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            roadmap_id: roadmapId,
            roadmap_step_id: stepNumber,
          }),
        });

        const data = await res.json();

        if (!res.ok || !data.past_interviews) {
          throw new Error(data.message || "Could not load your interview history.");
        }
        setInterviews(data.past_interviews);
        setError("");
      } catch (err) {
        console.error("Failed to load past interviews", err);
        setError("Could not load your interview history. Refresh the page to try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchInterviews();
  }, [roadmapId, stepNumber]);

  if (loading) {
    return <LoadingScreen title="Loading your interview history..." />;
  }

  const filtered = interviews.filter((item) => {
    if (filterMode === "passed") return item.passed;
    if (filterMode === "failed") return item.feedback_ready && !item.passed;
    return true;
  });

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 sm:px-6 md:px-10">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Connected Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
          >
            <ChevronLeft size={16} /> Dashboard
          </button>
          <span>/</span>
          <span className="text-slate-800 dark:text-slate-200 font-semibold truncate">
            Past Interviews
          </span>
        </div>

        {/* Heading Card */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 mb-2">
                <FolderClock size={13} /> Performance Archive
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Past Interviews
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Review your historical sessions, AI score progression, and question diagnostics.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
              <button
                onClick={() => setFilterMode("all")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterMode === "all"
                    ? "bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                All ({interviews.length})
              </button>
              <button
                onClick={() => setFilterMode("passed")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterMode === "passed"
                    ? "bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Passed
              </button>
              <button
                onClick={() => setFilterMode("failed")}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterMode === "failed"
                    ? "bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Needs Work
              </button>
            </div>
          </div>
        </div>

        {roadmapId !== -1 && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span>Showing one roadmap{stepNumber !== -1 ? `, step ${stepNumber}` : ""}.</span>
            <button
              type="button"
              onClick={() => navigate("/past-interviews")}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Show all interviews
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {/* Empty State */}
        {error ? null : filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900/90 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-12 text-center max-w-lg mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
              <FolderClock size={24} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              No Interview Reports Found
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {interviews.length === 0
                ? "You haven't completed any mock interviews yet. Start one from your dashboard roadmap!"
                : "No interview sessions match the selected filter."}
            </p>
            <button
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 transition"
            >
              <span>Go to Roadmaps</span>
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((interview) => (
              <div
                key={interview.id}
                role="link"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter") navigate(`/feedback/${interview.id}`);
                }}
                onClick={() => navigate(`/feedback/${interview.id}`)}
                className="group cursor-pointer bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-300 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {interview.roadmap_title || "General Mock Interview"}
                      </span>
                      {interview.step_number > 0 && (
                        <span className="text-[11px] font-semibold text-slate-400">
                          • Step {interview.step_number}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {interview.step_number > 0 ? `${interview.roadmap_title} Round` : "Tailored mock interview"}
                    </h2>
                  </div>

                  {!interview.feedback_ready ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 w-fit">
                      <Sparkles size={14} /> Feedback pending
                    </span>
                  ) : interview.passed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60 w-fit">
                      <CheckCircle2 size={14} /> Passed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60 w-fit">
                      <XCircle size={14} /> Needs Work
                    </span>
                  )}
                </div>

                {/* Score Pills */}
                {interview.feedback_ready && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-0.5">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500">
                      Overall
                    </span>
                    <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                      {interview.overall_score}/100
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-0.5">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Cpu size={11} /> Technical
                    </span>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200">
                      {interview.technical_score}/100
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-0.5">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <MessageSquare size={11} /> Comm.
                    </span>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200">
                      {interview.communication_score}/100
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-0.5">
                    <span className="text-[11px] font-semibold uppercase text-slate-400 dark:text-slate-500 flex items-center gap-1">
                      <Mic size={11} /> Verbal
                    </span>
                    <p className="text-lg font-bold text-slate-800 dark:text-slate-200">
                      {interview.speech_score}/100
                    </p>
                  </div>
                </div>}

                {/* Footer with date and view report */}
                <div className="pt-2 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    {interview.created_at
                      ? new Date(interview.created_at).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "Recent"}
                  </span>

                  <span className="font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                    <span>{interview.feedback_ready ? "View AI Analysis" : "Get AI feedback"}</span>
                    <ChevronRight size={15} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}