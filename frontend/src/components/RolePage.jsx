import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import useUser from "../context/UserContext";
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

function RolePage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState(null);
  const [mode, setMode] = useState("beginner");
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [topicLanguages, setTopicLanguages] = useState({});
  const [readyLevel, setReadyLevel] = useState("intermediate");

  const [beginnerTopics, setBeginnerTopics] = useState([]);
  const [individualTopics, setIndividualTopics] = useState([]);

  const handleContinue = async () => {
    setLoading(true);

    let payloadTopics = {};

    if (mode === "beginner") {
      topicLanguages.forEach((item) => {
        payloadTopics[item.topic] = item.language;
      });
    } else if (mode === "focus") {
      selectedTopics.forEach((topic) => {
        if (topicLanguages[topic]) {
          payloadTopics[topic] = topicLanguages[topic];
        }
      });
    } else if (mode === "ready") {
      [...beginnerTopics, ...individualTopics].forEach(({ topic }) => {
        payloadTopics[topic] = null;
      });
    }

    try {
      const res = await fetch("http://localhost:5000/generate-roadmap", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role_id: role.id,
          mode,
          topics: payloadTopics,
        }),
      });

      const data = await res.json();

      if (data.success) {
        navigate(`/roadmap/${data.roadmap_id}`);
      }
    } catch (err) {
      console.error("Failed to generate roadmap", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchRole = async () => {
      try {
        const res = await fetch(`http://localhost:5000/role/${id}`);
        const data = await res.json();

        setRole(data);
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
          tmp1.map(({ topic, languages }) => ({
            topic,
            language: languages.length > 0 ? languages[0] : null,
          }))
        );
      } catch (err) {
        console.error(err);
      }
    };

    fetchRole();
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
      desc: "Target individual concepts, programming languages, or custom topics.",
      icon: Target,
    },
    {
      id: "ready",
      title: "Interview Ready Mode",
      desc: "Simulate full multi-topic mock interviews at intermediate or advanced level.",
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
                <div
                  key={m.id}
                  onClick={() => {
                    setMode(m.id);
                    if (m.id === "beginner") {
                      setTopicLanguages(
                        beginnerTopics.map(({ topic, languages }) => ({
                          topic,
                          language: languages.length > 0 ? languages[0] : null,
                        }))
                      );
                    } else if (m.id === "focus") {
                      setTopicLanguages({});
                    }
                  }}
                  className={`cursor-pointer rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between ${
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
                </div>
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
                          defaultValue={languages[0]}
                          onChange={(e) =>
                            setTopicLanguages((prev) =>
                              prev.map((t) =>
                                t.topic === topic ? { topic, language: e.target.value } : t
                              )
                            )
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
                  { id: "intermediate", label: "Intermediate", desc: "Core algorithms, component design, best practices" },
                  { id: "advanced", label: "Advanced", desc: "High-scale systems, deep architecture trade-offs, edge cases" },
                ].map((lvl) => (
                  <label
                    key={lvl.id}
                    onClick={() => setReadyLevel(lvl.id)}
                    className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${
                      readyLevel === lvl.id
                        ? "border-indigo-600 dark:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 ring-2 ring-indigo-500/20"
                        : "border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="readiness"
                      checked={readyLevel === lvl.id}
                      onChange={() => setReadyLevel(lvl.id)}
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