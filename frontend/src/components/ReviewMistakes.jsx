import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Target } from "lucide-react";
import { apiFetch } from "../api";

function WeakQuestion({ item }) {
  const navigate = useNavigate();
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);

  return (
    <article className="space-y-3 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>{item.roadmap_title} · Step {item.step_number}</span>
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          Scored {Math.round(item.technical_score)}/100
        </span>
      </div>
      <h2 className="font-bold leading-relaxed text-slate-900 dark:text-white">{item.question}</h2>
      <textarea
        rows={3}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        aria-label="Your new answer"
        placeholder="Try answering again from memory..."
        className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
      />

      {revealed && (
        <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/80">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Reference answer</h3>
            <p className="mt-1 whitespace-pre-wrap leading-relaxed">{item.reference_answer}</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Check you covered</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {(item.expected_answer_points || []).map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          </div>
          {item.feedback && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Feedback last time</h3>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed">{item.feedback}</p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setRevealed((value) => !value)}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {revealed ? "Hide answer" : "Compare with reference"}
        </button>
        <button
          type="button"
          onClick={() => navigate(`/feedback/${item.session_id}`)}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Full report
        </button>
      </div>
    </article>
  );
}

export default function ReviewMistakes() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/review-questions")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const body = await res.json();
        if (active) setData(body);
      })
      .catch(() => {
        if (active) setError("Could not load your weak spots. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Target className="text-indigo-500" /> Weak Spots
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Questions from your mock interviews that scored below {data?.threshold ?? 60}, lowest first.
          </p>
        </header>

        {error ? (
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        ) : !data ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : data.questions.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Nothing to fix yet. Low-scoring answers from your mock interviews will collect here.
          </p>
        ) : (
          data.questions.map((item) => <WeakQuestion key={item.id} item={item} />)
        )}
      </div>
    </div>
  );
}
