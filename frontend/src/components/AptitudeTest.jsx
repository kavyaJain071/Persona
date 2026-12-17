import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock3 } from "lucide-react";
import { apiFetch } from "../api";

const storageKey = (id) => `persona-aptitude-${id}`;

function readAnswers(id) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(id))) || {};
  } catch {
    return {};
  }
}

const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function optionClass(test, question, index, selected) {
  if (test.submitted) {
    if (index === question.answer) return "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";
    if (index === question.chosen) return "border-rose-500 bg-rose-50 dark:bg-rose-950/40";
    return "border-slate-200 dark:border-slate-700";
  }
  return selected
    ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50"
    : "border-slate-200 dark:border-slate-700";
}

export default function AptitudeTest() {
  const { attemptId } = useParams();
  // The key starts fresh state for each test.
  return <Test key={attemptId} attemptId={attemptId} />;
}

function Test({ attemptId }) {
  const [test, setTest] = useState(null);
  const [answers, setAnswers] = useState(() => readAnswers(attemptId));
  const [left, setLeft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // The timer reads the latest answers through this, without restarting.
  const latest = useRef(answers);

  useEffect(() => {
    latest.current = answers;
  }, [answers]);

  useEffect(() => {
    let active = true;
    apiFetch(`/aptitude/${attemptId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        if (!active) return;
        setTest(data);
        setLeft(data.seconds_left);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Could not load this test.");
      });
    return () => {
      active = false;
    };
  }, [attemptId]);

  const submit = useCallback(async () => {
    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(`/aptitude/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: latest.current }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      localStorage.removeItem(storageKey(attemptId));
      setTest(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (submitError) {
      setError(submitError.message || "Could not submit. Your answers are kept; try again.");
    } finally {
      setSaving(false);
    }
  }, [attemptId]);

  const running = test && !test.submitted;
  const startSeconds = test?.seconds_left;

  useEffect(() => {
    if (!running) return undefined;
    const end = Date.now() + startSeconds * 1000;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        submit();
      }
    }, 500);
    return () => clearInterval(timer);
  }, [running, startSeconds, submit]);

  const choose = (questionId, index) => {
    const next = { ...answers, [questionId]: index };
    setAnswers(next);
    localStorage.setItem(storageKey(attemptId), JSON.stringify(next));
  };

  if (!test) {
    return (
      <div className="px-4 pt-28 text-center text-sm">
        {error ? <p role="alert" className="text-rose-600">{error}</p> : <p className="text-slate-500">Loading...</p>}
      </div>
    );
  }

  const answered = test.questions.filter((item) => answers[item.id] !== undefined).length;

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-4">
        <Link to="/aptitude" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500">
          <ArrowLeft size={15} /> All tests
        </Link>

        {test.submitted ? (
          <div className="rounded-3xl border border-indigo-200 bg-indigo-50 p-6 dark:border-indigo-900 dark:bg-indigo-950/40">
            <h1 className="text-2xl font-extrabold">You scored {test.correct} of {test.total}</h1>
            {test.timed_out && (
              <p className="mt-1 text-sm text-rose-600">The time ran out before this test was submitted.</p>
            )}
          </div>
        ) : (
          <div className="sticky top-20 z-10 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 text-sm font-bold shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span>{answered} of {test.total} answered</span>
            <span role="timer" className={`inline-flex items-center gap-1.5 ${left < 60 ? "text-rose-600" : ""}`}>
              <Clock3 size={16} /> {clock(left ?? 0)}
            </span>
          </div>
        )}

        {test.questions.map((question, number) => (
          <fieldset
            key={question.id}
            disabled={test.submitted}
            className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <legend className="sr-only">Question {number + 1}</legend>
            <p className="font-semibold">{number + 1}. {question.question}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {question.options.map((option, index) => (
                <label
                  key={index}
                  className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${optionClass(test, question, index, answers[question.id] === index)}`}
                >
                  <input
                    type="radio"
                    name={question.id}
                    checked={test.submitted ? question.chosen === index : answers[question.id] === index}
                    onChange={() => choose(question.id, index)}
                  />
                  {option}
                  {test.submitted && index === question.answer && <span className="ml-auto text-xs font-bold">Correct</span>}
                </label>
              ))}
            </div>
            {test.submitted && (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{question.explanation}</p>
            )}
          </fieldset>
        ))}

        {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
        {!test.submitted && (
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Submitting..." : "Submit test"}
          </button>
        )}
      </div>
    </div>
  );
}
