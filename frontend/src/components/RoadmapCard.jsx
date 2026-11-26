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

function RoadmapCard({ roadmap }) {
  const navigate = useNavigate();

  const iconMap = {
    Code2,
    Brain,
    Database,
    Monitor,
    Bot,
  };
  const Icon = iconMap[roadmap.icon] || Bot;

  return (
    <div className="group relative bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between">
      {/* Top Banner & Icon */}
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-300">
            <Icon size={26} />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active
          </span>
        </div>

        <div className="mt-5">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {roadmap.role_title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Personalized preparation journey
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
        <button
          onClick={() =>
            navigate("/past-interviews", {
              state: {
                roadmapId: roadmap.roadmap_id,
                roadmapStepId: -1,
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