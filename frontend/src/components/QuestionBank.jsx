import { useEffect, useState } from "react";
import { Library, Shuffle } from "lucide-react";
import { apiFetch } from "../api";
import RecallCard from "./RecallCard";

const HR_ROLE = "HR and behavioral";
const STATUS_OPTIONS = [
  { value: "confident", label: "Confident", active: "bg-emerald-600 text-white border-emerald-600" },
  { value: "revisit", label: "Revisit", active: "bg-amber-500 text-white border-amber-500" },
];

const unique = (values) => [...new Set(values)];
const randomItem = (items) => items[Math.floor(Math.random() * items.length)];

export default function QuestionBank() {
  const [questions, setQuestions] = useState(null);
  const [role, setRole] = useState(HR_ROLE);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [randomId, setRandomId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/question-bank")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) setQuestions(data.questions);
      })
      .catch(() => {
        if (active) setError("Could not load the question bank. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const mark = async (question, value) => {
    const next = question.status === value ? null : value;
    setError("");
    try {
      const res = await apiFetch(`/question-bank/${question.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) throw new Error();
      setQuestions((current) =>
        current.map((item) => (item.id === question.id ? { ...item, status: next } : item)),
      );
    } catch {
      setError("Could not save your progress.");
    }
  };

  const inRole = (questions || []).filter((item) => item.role === role);
  const visible = inRole.filter(
    (item) =>
      (category === "all" || item.category === category) &&
      (status === "all" || (status === "new" ? !item.status : item.status === status)),
  );
  const shown = randomId ? (questions || []).filter((item) => item.id === randomId) : visible;
  const confident = inRole.filter((item) => item.status === "confident").length;

  const pickRandom = () => {
    const pool = visible.filter((item) => item.id !== randomId);
    if (pool.length) setRandomId(randomItem(pool).id);
  };

  const selectClass =
    "rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900";

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Library className="text-indigo-500" /> Question Bank
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Common interview questions with model answers. No AI credits needed.
          </p>
        </header>

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {!questions ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Role"
                value={role}
                onChange={(event) => {
                  setRole(event.target.value);
                  setCategory("all");
                  setRandomId(null);
                }}
                className={selectClass}
              >
                {unique(questions.map((item) => item.role)).map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <select
                aria-label="Category"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setRandomId(null);
                }}
                className={selectClass}
              >
                <option value="all">All categories</option>
                {unique(inRole.map((item) => item.category)).map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <select
                aria-label="Status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setRandomId(null);
                }}
                className={selectClass}
              >
                <option value="all">Any status</option>
                <option value="new">Not marked</option>
                <option value="revisit">Revisit</option>
                <option value="confident">Confident</option>
              </select>
              <button
                type="button"
                onClick={pickRandom}
                disabled={!visible.length}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-60 dark:border-indigo-800 dark:text-indigo-300"
              >
                <Shuffle size={15} /> Random question
              </button>
              {randomId && (
                <button type="button" onClick={() => setRandomId(null)} className="text-sm font-semibold text-slate-500">
                  Show all
                </button>
              )}
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Confident on {confident} of {inRole.length} in {role}
            </p>

            {shown.length === 0 && (
              <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800">
                No questions match these filters.
              </p>
            )}
            {shown.map((item) => (
              <RecallCard
                key={item.id}
                meta={item.category}
                question={item.question}
                referenceAnswer={item.reference_answer}
                points={item.key_points}
                actions={STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={item.status === option.value}
                    onClick={() => mark(item, option.value)}
                    className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
                      item.status === option.value ? option.active : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
