import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";
import {
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  Lock,
  CheckCircle2,
  PlayCircle,
  Clock,
  Sparkles,
  BookOpen,
  Award,
  AlertTriangle,
  Code2,
  History,
  Trash2,
  ArrowRight,
  Building2,
  CalendarDays,
  Gauge,
} from "lucide-react";
import { apiFetch } from "../api";

function RoadmapPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [roadmap, setRoadmap] = useState(null);
  const [currentStep, setCurrentStep] = useState(null);
  const [expandedStep, setExpandedStep] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");

  const handleStartInterview = async (stepNumber) => {
    setLoading(true);
    setError("");

    try {
      const res = await apiFetch("/generate-interview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roadmap_id: Number(id),
          step_number: stepNumber,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        navigate(`/interview/${data.session_id}`);
      } else {
        setError(data.message || "Could not start this interview. Please try again.");
      }
    } catch (err) {
      console.error("Failed to generate interview", err);
      setError("Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this roadmap? Its tasks, practice cards and interview history are removed permanently.")) {
      return;
    }
    setError("");
    try {
      const res = await apiFetch(`/roadmap/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Could not delete this roadmap.");
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Could not delete this roadmap.");
    }
  };

  useEffect(() => {
    apiFetch(`/roadmap/${id}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("This roadmap could not be found or is no longer available.");
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setRoadmap(data.roadmap);
          setCurrentStep(data.current_step);
          // Auto-expand the current active step
          setExpandedStep(data.current_step || 1);
        }
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || "Could not load this roadmap.");
      })
      .finally(() => {
        setPageLoading(false);
      });
  }, [id, navigate]);

  if (pageLoading) {
    return <LoadingScreen title="Loading your roadmap..." />;
  }
  if (!roadmap) {
    return (
      <div className="min-h-screen pt-28 px-4">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
          <button
            onClick={() => navigate("/")}
            className="mt-5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Return to dashboard
          </button>
        </div>
      </div>
    );
  }
  if (loading) {
    return <LoadingScreen title="Preparing your AI interview..." />;
  }

  const steps = roadmap.roadmap || [];
  const totalSteps = steps.length;
  const completedSteps = Math.min(totalSteps, Math.max(0, (currentStep || 1) - 1));
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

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
            {roadmap.role} Roadmap
          </span>
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {/* Header Hero Card */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
                <Sparkles size={13} /> Active Curriculum
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {roadmap.role}
              </h1>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 w-fit">
              <Clock size={15} className="text-indigo-500" />
              <span>Est. Duration: {roadmap.estimated_total_duration}</span>
            </div>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            Progress step-by-step through voice-simulated interviews. Review AI evaluation, solidify key architectural patterns, and unlock subsequent milestone rounds.
          </p>

          <div className="flex flex-wrap gap-2">
            {roadmap.target_company && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300">
                <Building2 size={14} /> Target: {roadmap.target_company}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Gauge size={14} /> {roadmap.experience_level} · {roadmap.weekly_hours} hrs/week
            </span>
            {roadmap.target_date && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <CalendarDays size={14} /> Target date: {roadmap.target_date}
              </span>
            )}
          </div>

          {/* Progress Bar */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-center text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Roadmap Progression</span>
              <span>{completedSteps} of {totalSteps} Steps Mastered ({progressPercent}%)</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Steps List */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Milestone Steps
            </h2>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              Click a step to view objectives & topics
            </span>
          </div>

          <div className="space-y-4">
            {steps.map((step) => {
              const isExpanded = expandedStep === step.step_number;
              const isCompleted = step.step_number < currentStep;
              const isCurrent = step.step_number === currentStep;
              const isLocked = step.step_number > currentStep;

              return (
                <div
                  key={step.step_number}
                  className={`bg-white dark:bg-slate-900/90 border rounded-3xl transition-all duration-200 overflow-hidden shadow-sm ${
                    isCurrent
                      ? "border-indigo-500 dark:border-indigo-500/80 ring-2 ring-indigo-500/10"
                      : "border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  {/* Step Header */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setExpandedStep(isExpanded ? null : step.step_number);
                      }
                    }}
                    onClick={() => setExpandedStep(isExpanded ? null : step.step_number)}
                    className="p-6 sm:p-7 cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition flex items-start justify-between gap-4"
                  >
                    <div className="flex items-start gap-4 flex-1">
                      {/* Step Indicator Icon */}
                      <div className="mt-1 flex-shrink-0">
                        {isCompleted ? (
                          <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
                            <CheckCircle2 size={20} />
                          </div>
                        ) : isCurrent ? (
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-500/30">
                            <span className="text-xs font-bold">{step.step_number}</span>
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400 flex items-center justify-center">
                            <Lock size={15} />
                          </div>
                        )}
                      </div>

                      {/* Title & Objective */}
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            Step {step.step_number}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              Current Round
                            </span>
                          )}
                          {isCompleted && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Completed
                            </span>
                          )}
                          {isLocked && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              Locked
                            </span>
                          )}
                        </div>

                        <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                          {step.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                          {step.objective}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
                        {step.estimated_duration}
                      </span>
                      <span aria-hidden="true" className="p-1 rounded-lg text-slate-400">
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </span>
                    </div>
                  </div>

                  {/* Expanded Content Details */}
                  {isExpanded && (
                    <div className="px-6 sm:px-8 pb-8 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-6 animate-in fade-in duration-150">
                      {/* Topics */}
                      <div>
                        <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4 flex items-center gap-2">
                          <BookOpen size={15} /> Topics Covered
                        </h4>

                        <div className="grid grid-cols-1 gap-4">
                          {step.topics?.map((topic, idx) => (
                            <div
                              key={idx}
                              className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <h5 className="font-bold text-slate-900 dark:text-white text-base">
                                  {topic.name}
                                </h5>
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50">
                                  {topic.language_used || "General"}
                                </span>
                              </div>

                              {/* What to study */}
                              {topic.what_to_study && (
                                <div className="space-y-1">
                                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    Study Focus:
                                  </span>
                                  <ul className="list-disc list-inside text-xs text-slate-600 dark:text-slate-300 space-y-1">
                                    {topic.what_to_study.map((item, i) => (
                                      <li key={i}>{item}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}

                              {/* Key Concepts */}
                              {topic.key_concepts && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {topic.key_concepts.map((concept, i) => (
                                    <span
                                      key={i}
                                      className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300"
                                    >
                                      {concept}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={() => navigate(
                                  `/roadmap/${id}/practice/${step.step_number}/${idx}`,
                                )}
                                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                              >
                                <BookOpen size={14} /> Practice this topic
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Requirements & Criteria */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1.5">
                          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Award size={14} className="text-emerald-500" /> Passing Requirement
                          </span>
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            Minimum score: {step.passing_score}%
                          </p>
                        </div>

                        {step.coding_round_policy?.applicable && (
                          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-1.5">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                              <Code2 size={14} className="text-indigo-500" /> Coding Section
                            </span>
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                              Difficulty: {step.coding_round_policy.recommended_difficulty || "Standard"}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Step Actions */}
                      <div className="pt-2 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() =>
                            navigate("/past-interviews", {
                              state: {
                                roadmapId: Number(id),
                                stepNumber: step.step_number,
                              },
                            })
                          }
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition"
                        >
                          <History size={14} /> Review Past Sessions
                        </button>

                        {!isLocked ? (
                          <button
                            onClick={() => handleStartInterview(step.step_number)}
                            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 transition"
                          >
                            <PlayCircle size={16} />
                            <span>{isCompleted ? "Practice Again" : "Start Voice Interview"}</span>
                            <ArrowRight size={14} />
                          </button>
                        ) : (
                          <button
                            disabled
                            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 text-xs font-semibold cursor-not-allowed"
                          >
                            <Lock size={14} /> Locked (Complete Step {step.step_number - 1})
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
          >
            <Trash2 size={14} /> Delete roadmap
          </button>
        </div>
      </div>
    </div>
  );
}

export default RoadmapPage;