import { useEffect, useState } from "react";
import RoleGrid from "./RoleGrid";
import useUser from "../context/UserContext";
import RoadmapCard from "./RoadmapCard";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  MapPin,
  History,
  TrendingUp,
  Compass,
  ArrowRight,
  BookOpen,
} from "lucide-react";

function Dashboard() {
  const navigate = useNavigate();
  const { userId, userName } = useUser();
  const [roadmaps, setRoadmaps] = useState([]);
  const [loadingRoadmaps, setLoadingRoadmaps] = useState(true);

  useEffect(() => {
    fetch("http://localhost:5000/roadmaps", {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        setRoadmaps(data || []);
        setLoadingRoadmaps(false);
      })
      .catch((err) => {
        console.error("Failed to load roadmaps", err);
        setLoadingRoadmaps(false);
      });
  }, [userId]);

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 sm:px-6 md:px-10">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Hero Welcome Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-8 md:p-12 shadow-xl shadow-indigo-950/20">
          {/* Ambient decorative lights */}
          <div className="absolute -right-10 -bottom-10 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute right-1/3 -top-10 w-60 h-60 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 border border-white/10 backdrop-blur-md">
              <Sparkles size={14} className="text-amber-300" />
              <span>Voice-Interactive AI Interviewer</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Welcome back,{" "}
              <span className="bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                {userName || "Candidate"}
              </span>{" "}
              👋
            </h1>

            <p className="text-base sm:text-lg text-indigo-100/90 leading-relaxed max-w-2xl">
              Elevate your interview performance. Practice speaking with AI in real time, receive multi-criteria feedback, and conquer your dream role roadmap.
            </p>

            <div className="pt-3 flex flex-wrap gap-3">
              <button
                onClick={() => {
                  const exploreSection = document.getElementById("explore-roles-section");
                  if (exploreSection) {
                    exploreSection.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-indigo-950 font-semibold text-sm hover:bg-indigo-50 transition shadow-md hover:scale-[1.02]"
              >
                <Compass size={16} /> Explore New Tracks
              </button>

              <button
                onClick={() => navigate("/past-interviews")}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-medium text-sm border border-white/20 transition backdrop-blur-sm"
              >
                <History size={16} /> Past Interviews
              </button>
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
              <BookOpen size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Active Roadmaps
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                {roadmaps.length}
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Interactive Practice
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                Real-Time Voice
              </p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800/60 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <Sparkles size={22} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                AI Evaluation
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">
                Rubric & Code
              </p>
            </div>
          </div>
        </div>

        {/* Ongoing Roadmaps Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                Ongoing Roadmaps
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Pick up right where you left off.
              </p>
            </div>
          </div>

          {loadingRoadmaps ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 h-56 animate-pulse"
                />
              ))}
            </div>
          ) : roadmaps.length === 0 ? (
            <div className="bg-white dark:bg-slate-900/90 border border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-10 md:p-14 text-center max-w-xl mx-auto space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/60 dark:border-indigo-800/60 flex items-center justify-center mx-auto text-indigo-600 dark:text-indigo-400">
                <Compass size={28} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                No Active Roadmaps Yet
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Choose a role track below to build your tailored roadmap with targeted interview questions and feedback.
              </p>
              <button
                onClick={() => {
                  const exploreSection = document.getElementById("explore-roles-section");
                  if (exploreSection) {
                    exploreSection.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition shadow-md shadow-indigo-500/20"
              >
                <span>Browse Roles Below</span>
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
              {roadmaps.map((roadmap) => (
                <RoadmapCard key={roadmap.roadmap_id} roadmap={roadmap} />
              ))}
            </div>
          )}
        </div>

        {/* Section Divider */}
        <div className="flex items-center gap-4 pt-6">
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
          <span className="text-xs uppercase tracking-widest text-slate-400 dark:text-slate-500 font-bold">
            Career Tracks
          </span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
        </div>

        {/* Explore Roles Section */}
        <div id="explore-roles-section" className="space-y-6 pt-2">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Explore Interview Roles
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Select a specialized role to generate a multi-stage preparation curriculum powered by AI.
            </p>
          </div>

          <RoleGrid embedded={true} />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;