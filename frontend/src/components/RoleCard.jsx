import { useNavigate } from "react-router-dom";
import {
  Code2,
  Brain,
  Database,
  Monitor,
  Bot,
  ArrowRight,
  Sparkles,
} from "lucide-react";

function RoleCard({ role }) {
  const navigate = useNavigate();

  const iconMap = {
    Code2,
    Brain,
    Database,
    Monitor,
    Bot,
  };
  const Icon = iconMap[role.icon] || Bot;

  return (
    <div
      onClick={() => navigate(`/role/${role.id}`)}
      className="group relative bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 rounded-3xl p-6 shadow-sm hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Icon & Badge */}
        <div className="flex items-center justify-between">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-500/10 to-violet-500/10 dark:from-indigo-500/20 dark:to-violet-500/20 border border-indigo-200/50 dark:border-indigo-800/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-105 group-hover:bg-gradient-to-tr group-hover:from-indigo-600 group-hover:to-violet-600 group-hover:text-white transition-all duration-300">
            <Icon size={26} />
          </div>

          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <Sparkles size={12} className="text-indigo-500" />
            AI Track
          </span>
        </div>

        {/* Content */}
        <div className="mt-5">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {role.title}
          </h3>

          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2.5 line-clamp-3 leading-relaxed">
            {role.description}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
        <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
          Curated Roadmap
        </span>

        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/role/${role.id}`);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform"
        >
          <span>Explore Track</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

export default RoleCard;