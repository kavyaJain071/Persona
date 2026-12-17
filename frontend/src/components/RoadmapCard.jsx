import { useNavigate } from "react-router-dom";
import {
  Code2,
  Brain,
  Database,
  Monitor,
  Bot,
  ArrowRight,
  History,
  Sparkles,
} from "lucide-react";
import { daysUntil } from "../utils/dates";

function RoadmapCard({ roadmap }) {
  const navigate = useNavigate();

  const iconMap = {
    Code2,
    Brain,
    Database,
    Monitor,
    Bot,
  };
  const Icon = iconMap[roadmap.role_icon] || Bot;
  const completedSteps = Math.min(
    roadmap.step_count || 0,
    Math.max(0, (roadmap.current_step || 1) - 1)
  );
  const progress = roadmap.step_count
    ? Math.round((completedSteps / roadmap.step_count) * 100)
    : 0;
  const daysLeft = roadmap.target_date ? daysUntil(roadmap.target_date) : null;
  const isComplete = roadmap.step_count > 0 && completedSteps === roadmap.step_count;

  return (
    <div className="group relative bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
      {/* Top Banner & Icon */}
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
            <Icon size={26} />
          </div>

          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
            isComplete
              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400 border-indigo-200/60 dark:border-indigo-800/60"
              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/60"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isComplete ? "bg-indigo-500" : "bg-emerald-500 animate-pulse"}`} />
            {isComplete ? "Complete" : "Active"}
          </span>
        </div>

        <div className="mt-5">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {roadmap.role_title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {roadmap.target_company
              ? `Personalized for ${roadmap.target_company}`
              : "Personalized preparation journey"}
          </p>
          {daysLeft != null && daysLeft >= 0 && (
            <p className={`mt-2 text-xs font-semibold ${daysLeft <= 7 ? "text-amber-600 dark:text-amber-400" : "text-indigo-600 dark:text-indigo-400"}`}>
              {daysLeft === 0 ? "Interview is today. Good luck!" : `${daysLeft} day${daysLeft === 1 ? "" : "s"} to your interview`}
            </p>
          )}
          {roadmap.step_count > 0 && (
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <span>{completedSteps} of {roadmap.step_count} steps</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
        <button
          onClick={() =>
            navigate("/past-interviews", {
              state: {
                roadmapId: roadmap.roadmap_id,
                stepNumber: -1,
              },
            })
          }
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-medium transition"
        >
          <History size={14} /> History
        </button>

        <button
          onClick={() => navigate(`/roadmap/${roadmap.roadmap_id}`)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-500/20 hover:shadow-indigo-500/30 transition"
        >
          <span>Continue</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default RoadmapCard;