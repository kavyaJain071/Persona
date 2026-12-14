import {
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  Home,
  RotateCcw,
  Sparkles,
  Award,
  TrendingUp,
  MessageSquare,
  Mic,
  Cpu,
  History,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";
import { apiFetch } from "../api";

function ProgressBar({ score }) {
  const normalized = Math.max(0, Math.min(100, score || 0));
  let color = "from-indigo-500 to-indigo-600";
  if (normalized >= 75) color = "from-emerald-500 to-teal-500";
  else if (normalized < 50) color = "from-amber-500 to-rose-500";

  return (
    <div className="w-full flex items-center gap-4">
      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-700`}
          style={{ width: `${normalized}%` }}
        />
      </div>
    </div>
  );
}

function ScoreRow({ title, score, icon: Icon }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          {Icon && <Icon size={14} className="text-indigo-500" />}
          {title}
        </span>
        <span className="text-slate-500 dark:text-slate-400">{score || 0}/100</span>
      </div>
      <ProgressBar score={score} />
    </div>
  );
}

const pendingFeedback = new Map();

function loadFeedback(sessionId) {
  if (!pendingFeedback.has(sessionId)) {
    const request = apiFetch(`/interview/${sessionId}/feedback`)
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .finally(() => pendingFeedback.delete(sessionId));
    pendingFeedback.set(sessionId, request);
  }
  return pendingFeedback.get(sessionId);
}

export default function FeedbackPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState("");
  const [openQuestion, setOpenQuestion] = useState(0);
  const [incomplete, setIncomplete] = useState(false);

  const handleStartInterview = async () => {
    // Resume mocks are not stored as text, so a new one starts from the form.
    if (!feedback.roadmap_id) {
      navigate("/mock");
      return;
    }
    setLoading(true);

    try {
      const res = await apiFetch("/generate-interview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roadmap_id: feedback.roadmap_id,
          step_number: feedback.step_number,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        navigate(`/interview/${data.session_id}`);
      } else {
        setError(data.message || "Could not start another interview.");
      }
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    async function fetchFeedback() {
      setLoading(true);
      setError("");
      try {
        const { ok, data } = await loadFeedback(sessionId);
        setIncomplete(Boolean(data.incomplete));

        if (ok && data.success) {
          setFeedback(data);
        } else {
          setError(data.message || "Could not load interview feedback.");
        }
      } catch {
        setError("Could not connect to the server. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchFeedback();
  }, [sessionId]);

  if (loading) {
    return <LoadingScreen title="Compiling your interview analysis..." />;
  }
  if (!feedback) {
    return (
      <div className="min-h-screen pt-28 px-4">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Feedback is unavailable</h1>
          <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {error || "Could not load interview feedback."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              onClick={() => navigate("/past-interviews")}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              Interview history
            </button>
            <button
              onClick={() => (incomplete ? navigate(`/interview/${sessionId}`) : window.location.reload())}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {incomplete ? "Resume interview" : "Try again"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const passed = feedback.passed;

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
          {feedback.roadmap_id && (
            <>
              <button
                onClick={() => navigate(`/roadmap/${feedback.roadmap_id}`)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 transition"
              >
                Roadmap
              </button>
              <span>/</span>
            </>
          )}
          <span className="text-slate-800 dark:text-slate-200 font-semibold truncate">
            Session Report
          </span>
        </div>

        {/* Heading & Verdict Card */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
                <Award size={13} /> Official AI Assessment
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                Interview Feedback
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Detailed feedback on technical depth, solution approach, communication, and transcript-based delivery.
              </p>
            </div>

            {passed ? (
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 font-bold text-sm shadow-sm w-fit">
                <CheckCircle2 size={20} />
                Passed Benchmark
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-400 font-bold text-sm shadow-sm w-fit">
                <XCircle size={20} />
                Needs Improvement
              </span>
            )}
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Overall Score
              </span>
              <p className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {feedback.overall_score}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <Cpu size={12} /> Technical
              </span>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {feedback.technical_score}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <MessageSquare size={12} /> Communication
              </span>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {feedback.communication_score}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 p-5 space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                <Mic size={12} />                 Verbal Delivery
              </span>
              <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {feedback.speech_score}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
            </div>
          </div>
        </div>

        {/* Insights 3-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Strengths */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              Key Strengths
            </h3>
            <ul className="space-y-2.5">
              {(feedback.strengths || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Areas to Improve
            </h3>
            <ul className="space-y-2.5">
              {(feedback.weaknesses || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Recommendations */}
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
              Recommendations
            </h3>
            <ul className="space-y-2.5">
              {(feedback.recommendations || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Question Review Section */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Question-by-Question Breakdown
            </h2>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {feedback.questions?.length || 0} Questions Evaluated
            </span>
          </div>

          <div className="space-y-4">
            {feedback.questions?.map((q, idx) => {
              const isOpen = openQuestion === idx;

              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm transition-all"
                >
                  <button
                    onClick={() => setOpenQuestion(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-6 text-left hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition gap-4"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                          Question {q.order || idx + 1}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                        {q.question}
                      </h3>
                    </div>

                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Score
                        </span>
                        <span className="font-extrabold text-sm text-slate-800 dark:text-slate-200">
                          {q.technical_score ?? 0}/100
                        </span>
                      </div>

                      <div className="p-1 rounded-lg text-slate-400">
                        {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="p-6 sm:p-8 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-6 animate-in fade-in duration-150">
                      {/* Sub-scores */}
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Dimension Ratings
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <ScoreRow title="Technical Depth" score={q.technical_score} icon={Cpu} />
                          <ScoreRow title="Communication" score={q.communication_score} icon={MessageSquare} />
                          <ScoreRow title="Verbal Delivery" score={q.speech_score} icon={Mic} />
                        </div>
                      </div>

                      {/* Your Answer */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Your Spoken & Coded Response
                        </h4>
                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed font-mono">
                          {q.user_answer || "No response recorded."}
                        </div>
                      </div>

                      {/* AI Feedback */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                          <Sparkles size={13} /> Persona AI Feedback & Analysis
                        </h4>
                        <div className="p-4 rounded-2xl border border-indigo-200/60 dark:border-indigo-800/60 bg-indigo-50/40 dark:bg-indigo-950/20 text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                          {q.feedback}
                        </div>
                      </div>

                      {/* Reference Answer */}
                      {q.reference_answer && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Model Reference Answer
                          </h4>
                          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-800/20 text-xs sm:text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                            {q.reference_answer}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {/* Connected Action Footer */}
        <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => navigate("/past-interviews")}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold transition"
          >
            <History size={16} /> All Past Interviews
          </button>

          <div className="flex items-center gap-3">
            {feedback.roadmap_id && (
              <button
                onClick={() => navigate(`/roadmap/${feedback.roadmap_id}`)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold transition"
              >
                <Home size={16} /> Return to Roadmap
              </button>
            )}

            <button
              onClick={handleStartInterview}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs sm:text-sm shadow-md shadow-indigo-500/25 transition"
            >
              <RotateCcw size={16} /> Practice Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
