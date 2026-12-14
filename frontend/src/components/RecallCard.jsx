import { useState } from "react";

const headingClass = "text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400";

export default function RecallCard({ meta, badge, question, referenceAnswer, points = [], feedback, actions }) {
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);

  return (
    <article className="space-y-3 rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>{meta}</span>
        {badge}
      </div>
      <h2 className="font-bold leading-relaxed text-slate-900 dark:text-white">{question}</h2>
      <textarea
        rows={3}
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        aria-label={`Your answer to: ${question}`}
        placeholder="Answer from memory before you compare..."
        className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800"
      />

      {revealed && (
        <div className="space-y-3 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/80">
          <div>
            <h3 className={headingClass}>Model answer</h3>
            <p className="mt-1 whitespace-pre-wrap leading-relaxed">{referenceAnswer}</p>
          </div>
          <div>
            <h3 className={headingClass}>Check you covered</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {points.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          </div>
          {feedback && (
            <div>
              <h3 className={headingClass}>Feedback last time</h3>
              <p className="mt-1 whitespace-pre-wrap leading-relaxed">{feedback}</p>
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
          {revealed ? "Hide answer" : "Compare with model answer"}
        </button>
        {actions}
      </div>
    </article>
  );
}
