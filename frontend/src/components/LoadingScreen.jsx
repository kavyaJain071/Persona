import { Sparkles } from "lucide-react";

function LoadingScreen({
  title = "Loading...",
  subtitle = "Please wait while Persona prepares everything for you.",
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-slate-50 dark:bg-[#070b14] transition-colors duration-200">
      <div className="relative flex items-center justify-center">
        {/* Ambient glow */}
        <div className="absolute -inset-4 rounded-full bg-indigo-500/20 blur-xl animate-pulse" />

        {/* Spinner ring */}
        <div className="w-16 h-16 rounded-full border-4 border-slate-200 dark:border-slate-800 border-t-indigo-600 dark:border-t-indigo-500 animate-spin" />

        {/* Center icon */}
        <div className="absolute text-indigo-600 dark:text-indigo-400">
          <Sparkles size={20} className="animate-pulse" />
        </div>
      </div>

      <h2 className="mt-8 text-2xl font-bold text-slate-800 dark:text-slate-100 tracking-tight text-center">
        {title}
      </h2>

      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 text-center max-w-sm leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}

export default LoadingScreen;