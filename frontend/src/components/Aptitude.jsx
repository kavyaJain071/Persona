import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Calculator } from "lucide-react";
import { apiFetch } from "../api";
import { formatDate } from "../utils/dates";

const LABELS = {
  quantitative: "Quantitative",
  logical: "Logical reasoning",
  verbal: "Verbal ability",
  mixed: "Mixed",
};

export default function Aptitude() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [starting, setStarting] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/aptitude")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const body = await res.json();
        if (active) setData(body);
      })
      .catch(() => {
        if (active) setError("Could not load aptitude tests. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const start = async (category) => {
    setStarting(category);
    setError("");
    try {
      const res = await apiFetch("/aptitude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message);
      navigate(`/aptitude/${body.id}`);
    } catch (startError) {
      setError(startError.message || "Could not start the test.");
      setStarting("");
    }
  };

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Calculator className="text-indigo-500" /> Aptitude Tests
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            20 questions in 20 minutes, like a campus online test. The timer starts when you do.
          </p>
        </header>

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {!data ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              {data.categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  disabled={Boolean(starting)}
                  onClick={() => start(category)}
                  className="rounded-3xl border border-slate-200 bg-white p-6 text-left font-bold hover:border-indigo-400 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900"
                >
                  {LABELS[category]}
                  <span className="mt-1 block text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {starting === category ? "Starting..." : "Start test"}
                  </span>
                </button>
              ))}
            </div>

            {data.attempts.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Recent tests</h2>
                {data.attempts.map((item) => (
                  <Link
                    key={item.id}
                    to={`/aptitude/${item.id}`}
                    className="flex justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span>
                      <b>{LABELS[item.category]}</b> · {formatDate(item.date)}
                    </span>
                    <span className="font-semibold">
                      {item.submitted ? `${item.correct}/${item.total}` : "Not submitted"}
                    </span>
                  </Link>
                ))}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
