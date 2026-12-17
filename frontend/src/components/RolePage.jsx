import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import LoadingScreen from "./LoadingScreen";
import {
  ChevronLeft,
  GraduationCap,
  Target,
  Zap,
  CheckCircle2,
  Code2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../api";
import { todayISO } from "../utils/dates";

function RolePage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(false);
  const [roleState, setRoleState] = useState({ id: null, role: null, error: "" });
  const role = roleState.id === id ? roleState.role : null;
  const roleError = roleState.id === id ? roleState.error : "";
  const [mode, setMode] = useState("beginner");
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [topicLanguages, setTopicLanguages] = useState({});
  const [experienceLevel, setExperienceLevel] = useState("beginner");
  const [targetCompany, setTargetCompany] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(5);
  const [targetDate, setTargetDate] = useState("");
  const [error, setError] = useState("");

  const [beginnerTopics, setBeginnerTopics] = useState([]);
  const [individualTopics, setIndividualTopics] = useState([]);

  const handleContinue = async () => {
    let payloadTopics = {};

    if (mode === "beginner") {
      beginnerTopics.forEach(({ topic }) => {
        payloadTopics[topic] = topicLanguages[topic] || null;
      });
    } else if (mode === "focus") {
      selectedTopics.forEach((topic) => {
        payloadTopics[topic] = topicLanguages[topic] || null;
      });
    } else if (mode === "ready") {
      [...beginnerTopics, ...individualTopics].forEach(({ topic }) => {
        payloadTopics[topic] = topicLanguages[topic] || null;
      });
    }
    if (Object.keys(payloadTopics).length === 0) {
      setError("Choose at least one topic before generating your roadmap.");
      return;
    }

    setLoading(true);
    try {
      setError("");
      const res = await apiFetch("/generate-roadmap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role_id: role.id,
          mode,
          topics: payloadTopics,
          experience_level: experienceLevel,
          target_company: targetCompany.trim(),
          weekly_hours: Number(weeklyHours),
          target_date: targetDate,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        navigate(`/roadmap/${data.roadmap_id}`);
      } else {
        setError(data.message || "Could not generate your roadmap. Please try again.");
      }
    } catch (err) {
      console.error("Failed to generate roadmap", err);
      setError("Could not connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchRole = async () => {
      try {
        const res = await apiFetch(`/role/${id}`);
        if (!res.ok) {
          throw new Error("This interview role could not be found.");
        }
        const data = await res.json();

        if (!active) return;
        setRoleState({ id, role: data, error: "" });
        let tmp1 = (data.beginner_topics || "")
          .split("|")
          .filter(Boolean)
          .map((item) => {
            const [topic, languages] = item.split(":");
            return {
              topic: topic.trim(),
              languages:
                languages && languages.length > 0
                  ? languages.split(",").map((l) => l.trim())
                  : [],
            };
          });

        let tmp2 = (data.individual_topics || "")
          .split("|")
          .filter(Boolean)
          .map((item) => {
            const [topic, languages] = item.split(":");
            return {
              topic: topic.trim(),
              languages:
                languages && languages.length > 0
                  ? languages.split(",").map((l) => l.trim())
                  : [],
            };
          });

        setBeginnerTopics(tmp1);
        setIndividualTopics(tmp2);

        setTopicLanguages(
          Object.fromEntries(
            tmp1.map(({ topic, languages }) => [topic, languages[0] || ""])
          )
        );
      } catch (err) {
        console.error(err);
        if (active) {
          setRoleState({
            id,
            role: null,
            error: err.message || "Could not load this interview role.",
          });
        }
      }
    };

    fetchRole();
    apiFetch("/me")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        const preferences = data?.preparation_preferences;
        if (!preferences) return;
        // Company Prep passes the company and test date in the address.
        const query = new URLSearchParams(window.location.search);
        setExperienceLevel(preferences.experience_level || "beginner");
        setTargetCompany(query.get("company") || preferences.target_company || "");
        setWeeklyHours(preferences.weekly_hours || 5);
        const savedDate = query.get("date") || preferences.target_date || "";
        setTargetDate(savedDate >= todayISO() ? savedDate : "");
      })
      .catch((err) => console.error("Could not load preparation preferences", err));

    return () => {
      active = false;
    };
  }, [id]);

  const toggleTopic = (topic) => {
    const topicData = individualTopics.find((t) => t.topic === topic);

    setSelectedTopics((prev) => {
      if (prev.includes(topic)) {
        setTopicLanguages((langs) => {
          const copy = { ...langs };
          delete copy[topic];
          return copy;
        });
        return prev.filter((t) => t !== topic);
      }

      if (topicData && topicData.languages.length > 0) {
        setTopicLanguages((langs) => ({
          ...langs,
          [topic]: topicData.languages[0],
        }));
      }

      return [...prev, topic];
    });
  };

  if (!role) {
    if (roleError) {
      return (
        <div className="min-h-screen pt-28 px-4">
          <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{roleError}</p>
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
    return <LoadingScreen title="Loading Role Track..." />;
  }

  if (loading) {
    return <LoadingScreen title="Preparing your AI Roadmap..." />;
  }

  const modes = [
    {
      id: "beginner",
      title: "Beginning My Preparation",
      desc: "Complete comprehensive step-by-step foundation covering all essential topics.",
      icon: GraduationCap,
    },
    {
      id: "focus",
      title: "Focus on Specific Areas",
      desc: "Target specific concepts or programming languages that need more practice.",
      icon: Target,
    },
    {
      id: "ready",
      title: "Interview Ready Mode",
      desc: "Practice across the full role curriculum at your chosen experience level.",
      icon: Zap,
    },
  ];

  return (
    <div className="min-h-screen pt-24 pb-24 px-4 sm:px-6 md:px-10">
      <div className="max-w-4xl mx-auto space-y-8">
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
            {role.title}
          </span>
        </div>

        {/* Header Card */}
        <div className="relative overflow-hidden bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-8 shadow-sm">
          <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 w-fit mb-4">
            <Sparkles size={13} /> Curriculum Customizer
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {role.title}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {role.description}
          </p>
        </div>

        {/* Mode Selector Cards */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Choose Preparation Track
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Select how you'd like your AI roadmap and mock interviews structured.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {modes.map((m) => {
              const Icon = m.icon;
              const isSelected = mode === m.id;
              return (
                <button
                  type="button"
                  aria-pressed={isSelected}
                  key={m.id}
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === "beginner") {
                      setTopicLanguages((previous) => ({
                        ...previous,
                        ...Object.fromEntries(
                          beginnerTopics.map(({ topic, languages }) => [
                            topic,
                            previous[topic] || languages[0] || "",
                          ])
                        ),
                      }));
                    }
                  }}
                  className={`text-left cursor-pointer rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between ${
                    isSelected
                      ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20 shadow-md"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/40 dark:bg-slate-800/40"
                  }`}
                >
                  <div className="space-y-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <Icon size={20} />
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base">
                      {m.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {m.desc}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-slate-800/50 flex items-center justify-end">
                    <span
                      className={`text-xs font-semibold ${
                        isSelected
                          ? "text-indigo-600 dark:text-indigo-400"
                          : "text-slate-400"
                      }`}
                    >
                      {isSelected ? "Selected" : "Select"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Topic Configuration Card */}
        <div className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          {mode === "beginner" && (
            <div>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Foundational Curriculum
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  These topics will be sequenced automatically into your step-by-step roadmap.
                </p>
              </div>

              <div className="space-y-3">
                {beginnerTopics.map(({ topic, languages }) => (
                  <div
                    key={topic}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 size={16} />
                      </div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                        {topic}
                      </span>
                    </div>

                    {languages.length > 0 && (
                      <div className="flex items-center gap-2">
                        <Code2 size={14} className="text-slate-400" />
                        <select
                          className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                          value={topicLanguages[topic] || languages[0]}
                          onChange={(e) =>
                            setTopicLanguages((prev) => ({
                              ...prev,
                              [topic]: e.target.value,
                            }))
                          }
                        >
                          {languages.map((lang) => (
                            <option key={lang} value={lang}>
                              {lang}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === "focus" && (
            <div>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Target Specific Areas
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Choose the skills you want to strengthen and select the corresponding language.
                </p>
              </div>

              <div className="space-y-3">
                {individualTopics.map(({ topic, languages }) => {
                  const isChecked = selectedTopics.includes(topic);
                  return (
                    <div
                      key={topic}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border transition-all ${
                        isChecked
                          ? "border-indigo-400/80 dark:border-indigo-600/80 bg-indigo-50/40 dark:bg-indigo-950/20"
                          : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40"
                      }`}
                    >
                      <label className="flex items-center gap-3 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleTopic(topic)}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
                        />
                        <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                          {topic}
                        </span>
                      </label>

                      {isChecked && languages.length > 0 && (
                        <div className="flex items-center gap-2 pl-7 sm:pl-0">
                          <Code2 size={14} className="text-slate-400" />
                          <select
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            value={topicLanguages[topic] || languages[0]}
                            onChange={(e) =>
                              setTopicLanguages((prev) => ({
                                ...prev,
                                [topic]: e.target.value,
                              }))
                            }
                          >
                            {languages.map((lang) => (
                              <option key={lang} value={lang}>
                                {lang}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {mode === "ready" && (
            <div>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  Interview Readiness Simulation
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Full multi-topic questions covering architecture, coding, and real-world system reasoning.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { id: "beginner", label: "Beginner", desc: "Build core concepts and confidence from the ground up" },
                  { id: "intermediate", label: "Intermediate", desc: "Practice applied problem solving and common trade-offs" },
                  { id: "advanced", label: "Advanced", desc: "Explore deep architecture, complexity, and edge cases" },
                ].map((lvl) => (
                  <label
                    key={lvl.id}
                    onClick={() => setExperienceLevel(lvl.id)}
                    className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                      experienceLevel === lvl.id
                        ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="readiness"
                      checked={experienceLevel === lvl.id}
                      onChange={() => setExperienceLevel(lvl.id)}
                      className="mt-1 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">
                        {lvl.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {lvl.desc}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <section className="bg-white dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Make this plan yours
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Set your experience and schedule. Company research and behavioral practice will be included where relevant.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Experience level</span>
              <select
                value={experienceLevel}
                onChange={(event) => setExperienceLevel(event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Hours available per week</span>
              <input
                type="number"
                min="1"
                max="40"
                value={weeklyHours}
                onChange={(event) => setWeeklyHours(event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target company (optional)</span>
              <input
                type="text"
                maxLength="100"
                value={targetCompany}
                onChange={(event) => setTargetCompany(event.target.value)}
                placeholder="e.g. Acme"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Target interview date (optional)</span>
              <input
                type="date"
                min={todayISO()}
                value={targetDate}
                onChange={(event) => setTargetDate(event.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </label>
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {/* Bottom CTA */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={() => navigate("/")}
            className="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition"
          >
            Cancel
          </button>

          <button
            onClick={handleContinue}
            className="flex items-center gap-2 px-8 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5 transition"
          >
            <span>Generate Roadmap</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default RolePage;