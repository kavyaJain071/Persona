import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Target } from "lucide-react";
import { apiFetch } from "../api";
import RecallCard from "./RecallCard";

function WeakQuestion({ item }) {
  const navigate = useNavigate();

  return (
    <RecallCard
      meta={`${item.roadmap_title}${item.step_number ? ` · Step ${item.step_number}` : ""}`}
      badge={
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          Scored {Math.round(item.technical_score)}/100
        </span>
      }
      question={item.question}
      referenceAnswer={item.reference_answer}
      points={item.expected_answer_points || []}
      feedback={item.feedback}
      actions={
        <button
          type="button"
          onClick={() => navigate(`/feedback/${item.session_id}`)}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Full report
        </button>
      }
    />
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
