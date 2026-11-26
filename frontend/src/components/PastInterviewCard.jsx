import { useNavigate } from "react-router-dom";
import { CheckCircle2, XCircle, Calendar, ArrowRight, Cpu, MessageSquare, Mic } from "lucide-react";

function PastInterviewCard({ interview }) {
  const navigate = useNavigate();
  const percentage = interview.score || interview.overall_score || 0;

  return (
    <div
      onClick={() => navigate(`/feedback/${interview.session_id || interview.id}`)}
      className="group cursor-pointer bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-300 space-y-4"
    >
      <div className="flex justify-between items-start gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {interview.title || interview.roadmap_title || "Mock Interview"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
            <Calendar size={13} />
            {interview.date || (interview.created_at ? new Date(interview.created_at).toLocaleDateString() : "Recent")}
          </p>
        </div>

        {interview.level && (
          <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 text-xs font-semibold border border-indigo-200/60 dark:border-indigo-800/60">
            {interview.level}
          </span>
        )}
      </div>

      <div className="space-y-1.5 pt-2">
        <div className="flex justify-between text-xs font-semibold">
          <span className="text-slate-500 dark:text-slate-400">Overall Score</span>
          <span className="text-indigo-600 dark:text-indigo-400">{percentage}/100</span>
        </div>

        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/feedback/${interview.session_id || interview.id}`);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform"
        >
          <span>View Detailed Feedback</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default PastInterviewCard;