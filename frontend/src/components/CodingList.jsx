import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Circle, CircleDot, Terminal } from "lucide-react";
import { apiFetch } from "../api";
import { DIFFICULTY_STYLES } from "../utils/difficulty";

const selectClass =
  "rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";

export default function CodingList() {
  const [problems, setProblems] = useState(null);
  const [difficulty, setDifficulty] = useState("all");
  const [topic, setTopic] = useState("all");
  const [status, setStatus] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/coding/problems")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) setProblems(data.problems);
      })
      .catch(() => {
        if (active) setError("Could not load the problems. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const topics = [...new Set((problems || []).flatMap((item) => item.topics))].sort();
  const visible = (problems || []).filter(
    (item) =>
      (difficulty === "all" || item.difficulty === difficulty) &&
      (topic === "all" || item.topics.includes(topic)) &&
      (status === "all" || item.solved === (status === "solved")),
  );

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Terminal className="text-indigo-500" /> Coding Practice
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Solve problems in Python, JavaScript, Java or C++ and check them against real tests.
          </p>
        </header>

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {!problems ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={selectClass}>
                <option value="all">All difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
              <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={selectClass}>
                <option value="all">All topics</option>
                {topics.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
                <option value="all">Any status</option>
                <option value="unsolved">Unsolved</option>
                <option value="solved">Solved</option>
              </select>
              <span className="text-xs font-semibold text-slate-500">
                {problems.filter((item) => item.solved).length} of {problems.length} solved
              </span>
            </div>

            {visible.length === 0 && (
              <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800">
                No problems match these filters.
              </p>
            )}
            <ul className="space-y-2">
              {visible.map((item) => {
                const Icon = item.solved ? CheckCircle2 : item.attempted ? CircleDot : Circle;
                return (
                  <li key={item.id}>
                    <Link
                      to={`/coding/${item.id}`}
                      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-900"
                    >
                      <Icon
                        size={18}
                        aria-label={item.solved ? "Solved" : item.attempted ? "Attempted" : "Not tried"}
                        className={item.solved ? "shrink-0 text-emerald-500" : "shrink-0 text-slate-400"}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-slate-900 dark:text-white">{item.title}</span>
                        <span className="block text-xs text-slate-500">{item.topics.join(", ")}</span>
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${DIFFICULTY_STYLES[item.difficulty]}`}>
                        {item.difficulty}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
