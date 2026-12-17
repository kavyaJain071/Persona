import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { ArrowLeft, Play, Send, Sparkles } from "lucide-react";
import { apiFetch } from "../api";
import useTheme from "../context/ThemeContext";
import { DIFFICULTY_STYLES } from "../utils/difficulty";

const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";
const headingClass = "text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400";

const VERDICTS = {
  accepted: "Accepted",
  ok: "Ran",
  wrong_answer: "Wrong answer",
  compile_error: "Compile error",
  runtime_error: "Runtime error",
  time_limit: "Time limit exceeded",
  output_limit: "Too much output",
};

const verdictClass = (verdict) =>
  verdict === "accepted" || verdict === "ok"
    ? "font-bold text-emerald-600 dark:text-emerald-400"
    : "font-bold text-rose-600 dark:text-rose-400";

const draftKey = (problemId, language) => `persona-code-${problemId}-${language}`;

function readDraft(problemId, language) {
  try {
    return localStorage.getItem(draftKey(problemId, language));
  } catch {
    return null;
  }
}

function writeDraft(problemId, language, code) {
  try {
    localStorage.setItem(draftKey(problemId, language), code);
  } catch {
    // Private browsing: the code just is not kept across refreshes.
  }
}

function Block({ label, text }) {
  if (text === undefined || text === null || text === "") return null;
  return (
    <div>
      <p className={headingClass}>{label}</p>
      <pre className="mt-1 max-h-40 overflow-auto rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">{text}</pre>
    </div>
  );
}

export default function CodingProblem() {
  const { problemId } = useParams();
  // The key resets editor state when moving between problems.
  return <Workspace key={problemId} problemId={problemId} />;
}

function Workspace({ problemId }) {
  const { theme } = useTheme();
  const [problem, setProblem] = useState(null);
  const [language, setLanguage] = useState(() => localStorage.getItem("persona-code-language") || "python");
  const [code, setCode] = useState("");
  const [customInput, setCustomInput] = useState(null);
  const [busy, setBusy] = useState("");
  const [outcome, setOutcome] = useState(null);
  const [review, setReview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch(`/coding/problems/${problemId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        if (!active) return;
        const saved = localStorage.getItem("persona-code-language") || "python";
        setProblem(data);
        setCode(readDraft(problemId, saved) ?? data.starters[saved]);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Could not load this problem.");
      });
    return () => {
      active = false;
    };
  }, [problemId]);

  const changeCode = (value) => {
    setCode(value || "");
    writeDraft(problemId, language, value || "");
  };

  const changeLanguage = (next) => {
    setLanguage(next);
    localStorage.setItem("persona-code-language", next);
    setCode(readDraft(problemId, next) ?? problem.starters[next]);
  };

  const post = async (path, body) => {
    const res = await apiFetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    return data;
  };

  const act = async (action) => {
    setBusy(action);
    setError("");
    setOutcome(null);
    setReview(null);
    try {
      const body = { language, code };
      if (action === "run" && customInput !== null) body.input = customInput;
      const data = await post(`/coding/problems/${problemId}/${action}`, body);
      setOutcome(data);
      if (data.submission) {
        setProblem((current) => ({
          ...current,
          submissions: [data.submission, ...current.submissions].slice(0, 5),
        }));
      }
    } catch (actionError) {
      setError(actionError.message || "Could not run your code.");
    } finally {
      setBusy("");
    }
  };

  const askReview = async (submission) => {
    setBusy("review");
    setError("");
    try {
      const data = await post(`/coding/submissions/${submission.id}/review`, {});
      setReview(data.review);
    } catch (reviewError) {
      setError(reviewError.message || "Could not review your code.");
    } finally {
      setBusy("");
    }
  };

  if (!problem) {
    return (
      <div className="px-4 pt-28 text-center text-sm">
        {error ? <p role="alert" className="text-rose-600">{error}</p> : <p className="text-slate-500">Loading...</p>}
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <Link to="/coding" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
          <ArrowLeft size={15} /> All problems
        </Link>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={`${cardClass} space-y-4 text-sm leading-relaxed`}>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{problem.title}</h1>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${DIFFICULTY_STYLES[problem.difficulty]}`}>
                {problem.difficulty}
              </span>
            </div>
            <p className="whitespace-pre-wrap">{problem.statement}</p>
            <div>
              <p className={headingClass}>Input</p>
              <p>{problem.input_format}</p>
            </div>
            <div>
              <p className={headingClass}>Output</p>
              <p>{problem.output_format}</p>
            </div>
            {problem.samples.map((sample, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-2">
                <Block label={`Sample input ${index + 1}`} text={sample.input} />
                <Block label={`Sample output ${index + 1}`} text={sample.output} />
              </div>
            ))}
            {problem.submissions.length > 0 && (
              <details>
                <summary className="cursor-pointer font-semibold">Your recent submissions</summary>
                <ul className="mt-2 space-y-1">
                  {problem.submissions.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <span className={verdictClass(item.verdict)}>{VERDICTS[item.verdict]}</span>{" "}
                        {problem.languages[item.language]}, {item.passed}/{item.total}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setLanguage(item.language);
                          setCode(item.code);
                          writeDraft(problemId, item.language, item.code);
                        }}
                        className="font-semibold text-indigo-600 dark:text-indigo-400"
                      >
                        Load code
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </section>

          <section className={`${cardClass} min-w-0 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                aria-label="Language"
                value={language}
                onChange={(event) => changeLanguage(event.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                {Object.entries(problem.languages).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button type="button" onClick={() => changeCode(problem.starters[language])} className="text-xs font-semibold text-slate-500">
                Reset code
              </button>
            </div>
            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <Editor
                height="380px"
                language={language}
                theme={theme === "dark" ? "vs-dark" : "vs-light"}
                value={code}
                onChange={changeCode}
                options={{ minimap: { enabled: false }, fontSize: 13, scrollBeyondLastLine: false }}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={customInput !== null}
                onChange={(event) => setCustomInput(event.target.checked ? problem.samples[0].input : null)}
              />
              Run with my own input
            </label>
            {customInput !== null && (
              <textarea
                rows={4}
                value={customInput}
                onChange={(event) => setCustomInput(event.target.value)}
                aria-label="Your input"
                className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            )}

            {!problem.runner_available && (
              <p className="text-sm text-amber-700 dark:text-amber-300">
                Running code needs the Docker setup. You can still write and save your solution.
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => act("run")}
                disabled={Boolean(busy)}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-60 dark:border-indigo-800 dark:text-indigo-300"
              >
                <Play size={15} /> {busy === "run" ? "Running..." : "Run"}
              </button>
              <button
                type="button"
                onClick={() => act("submit")}
                disabled={Boolean(busy)}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                <Send size={15} /> {busy === "submit" ? "Judging..." : "Submit"}
              </button>
            </div>

            <div aria-live="polite" className="space-y-3 text-sm">
              {error && <p role="alert" className="text-rose-600 dark:text-rose-400">{error}</p>}
              {outcome?.compile_error && (
                <>
                  <p className={verdictClass("compile_error")}>Compile error</p>
                  <Block label="Compiler output" text={outcome.compile_error} />
                </>
              )}
              {outcome?.results?.map((result, index) => (
                <div key={index} className="space-y-2">
                  <p>
                    <span className={verdictClass(result.verdict)}>{VERDICTS[result.verdict]}</span>
                    <span className="text-slate-500"> · case {index + 1} · {result.seconds}s</span>
                  </p>
                  <Block label="Your output" text={result.output} />
                  {result.verdict === "wrong_answer" && <Block label="Expected" text={result.expected} />}
                  <Block label="Errors" text={result.error} />
                </div>
              ))}
              {outcome?.submission && (
                <div className="space-y-2">
                  <p>
                    <span className={verdictClass(outcome.submission.verdict)}>
                      {VERDICTS[outcome.submission.verdict]}
                    </span>
                    <span className="text-slate-500">
                      {" "}· passed {outcome.submission.passed} of {outcome.submission.total} tests
                    </span>
                  </p>
                  {outcome.detail && (
                    <>
                      {outcome.detail.test && <p className="text-slate-500">First problem on test {outcome.detail.test}.</p>}
                      <Block label="Input" text={outcome.detail.input} />
                      <Block label="Your output" text={outcome.detail.output} />
                      <Block label="Expected" text={outcome.detail.expected} />
                      <Block label="Errors" text={outcome.detail.error} />
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => askReview(outcome.submission)}
                    disabled={Boolean(busy)}
                    className="inline-flex items-center gap-2 font-semibold text-indigo-600 disabled:opacity-60 dark:text-indigo-400"
                  >
                    <Sparkles size={15} /> {busy === "review" ? "Reviewing..." : "AI review of this code"}
                  </button>
                </div>
              )}
              {review && (
                <div className="space-y-2 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/80">
                  <p>{review.summary}</p>
                  <p><b>Time:</b> {review.time_complexity} · <b>Space:</b> {review.space_complexity}</p>
                  {[["Strengths", review.strengths], ["Improve", review.improvements]].map(([title, items]) => (
                    <div key={title}>
                      <p className={headingClass}>{title}</p>
                      <ul className="list-disc pl-5">
                        {items.map((item, index) => <li key={index}>{item}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
