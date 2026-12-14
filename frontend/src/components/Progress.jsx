import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";
import { apiFetch } from "../api";
import { formatDate } from "../utils/dates";
import ScoreChart from "./ScoreChart";

const DIMENSIONS = [
  ["technical_score", "Technical"],
  ["communication_score", "Communication"],
  ["speech_score", "Verbal delivery"],
];

const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";

const days = (count) => `${count} day${count === 1 ? "" : "s"}`;

function WeakList({ title, items }) {
  return (
    <section className={`${cardClass} space-y-3`}>
      <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
      {items.map((item) => (
        <div key={item.name} className="flex justify-between gap-3 text-sm">
          <span className="capitalize">{item.name.replace("_", " ")}</span>
          <span className="shrink-0 font-semibold">{item.score}/100</span>
        </div>
      ))}
    </section>
  );
}

export default function Progress() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/progress")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const body = await res.json();
        if (active) setData(body);
      })
      .catch(() => {
        if (active) setError("Could not load your progress. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <TrendingUp className="text-indigo-500" /> Progress
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            How often you practise and how your mock interview scores are moving.
          </p>
        </header>

        {error ? (
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        ) : !data ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["Current streak", days(data.streak.current), data.streak.practised_today ? "Practised today" : "Practise today to keep it going"],
                ["Longest streak", days(data.streak.longest), "Consecutive days with practice"],
                ["Coding", `${data.problems_solved} solved`, "Problems that passed every test"],
                ["Aptitude", data.aptitude.average == null ? "No test yet" : `${data.aptitude.average}%`, `${data.aptitude.tests} test${data.aptitude.tests === 1 ? "" : "s"} taken`],
                ["Average score", data.average_score == null ? "No score yet" : `${data.average_score}/100`, `${data.interview_count} scored interview${data.interview_count === 1 ? "" : "s"}`],
              ].map(([label, value, note]) => (
                <div key={label} className={cardClass}>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{note}</p>
                </div>
              ))}
            </div>

            {data.trend.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                Finish a mock interview and open its feedback to start your score history.
              </p>
            ) : (
              <>
                <section className={`${cardClass} space-y-3`}>
                  <h2 className="font-bold text-slate-900 dark:text-white">Overall score over time</h2>
                  <ScoreChart points={data.trend} />
                  <details className="text-sm">
                    <summary className="cursor-pointer font-semibold text-slate-500">View as table</summary>
                    <table className="mt-2 w-full text-left">
                      <thead>
                        <tr><th className="py-1">Date</th><th>Interview</th><th className="text-right">Score</th></tr>
                      </thead>
                      <tbody>
                        {data.trend.map((item, index) => (
                          <tr key={index} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="py-1">{formatDate(item.date)}</td>
                            <td>{item.label}</td>
                            <td className="text-right">{item.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </section>

                <section className={`${cardClass} space-y-4`}>
                  <h2 className="font-bold text-slate-900 dark:text-white">Average by skill</h2>
                  {DIMENSIONS.map(([key, label]) => (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{label}</span>
                        <span className="font-semibold">{data.dimensions[key] ?? "-"}/100</span>
                      </div>
                      <div className="h-2 rounded-r bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-r bg-indigo-600 dark:bg-indigo-400"
                          style={{ width: `${data.dimensions[key] ?? 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </section>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <WeakList title="Weakest question types" items={data.weak_types} />
                  <WeakList title="Weakest areas" items={data.weak_areas} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
