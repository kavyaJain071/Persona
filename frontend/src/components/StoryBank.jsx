import { useEffect, useState } from "react";
import { BookMarked, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "../api";

const FIELDS = [
  { key: "situation", label: "Situation", hint: "Where were you, and what was going on?" },
  { key: "task", label: "Task", hint: "What were you responsible for?" },
  { key: "action", label: "Action", hint: "What did you do? Say \"I\", not \"we\"." },
  { key: "result", label: "Result", hint: "What changed? Add a number if you can." },
];

const EMPTY_STORY = { title: "", situation: "", task: "", action: "", result: "" };

const PROMPTS = [
  "A time you solved a hard technical problem",
  "A disagreement in a team project",
  "A deadline you almost missed",
  "Something you learned quickly",
  "A mistake you made and fixed",
];

export default function StoryBank() {
  const [stories, setStories] = useState([]);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/stories")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) setStories(data.stories);
      })
      .catch(() => {
        if (active) setError("Could not load your stories. Refresh the page to try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(draft.id ? `/stories/${draft.id}` : "/stories", {
        method: draft.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setStories((current) =>
        draft.id
          ? current.map((story) => (story.id === draft.id ? data.story : story))
          : [data.story, ...current],
      );
      setDraft(null);
    } catch (saveError) {
      setError(saveError.message || "Could not save your story.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (story) => {
    if (!window.confirm(`Delete "${story.title}"? This cannot be undone.`)) return;
    setError("");
    try {
      const res = await apiFetch(`/stories/${story.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setStories((current) => current.filter((item) => item.id !== story.id));
    } catch {
      setError("Could not delete that story.");
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-300 bg-white p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800";
  const cardClass =
    "rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              <BookMarked className="text-indigo-500" /> Story Bank
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Write your STAR stories once, then rehearse them before HR and behavioral rounds.
            </p>
          </div>
          {!draft && (
            <button
              type="button"
              onClick={() => setDraft(EMPTY_STORY)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={16} /> New story
            </button>
          )}
        </header>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {draft && (
          <form onSubmit={save} className={`${cardClass} space-y-4`}>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Title</span>
              <input
                autoFocus
                required
                maxLength={120}
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                placeholder="e.g. Fixed our app the night before the hackathon demo"
                className={inputClass}
              />
            </label>
            {FIELDS.map(({ key, label, hint }) => (
              <label key={key} className="block space-y-1.5">
                <span className="text-sm font-semibold">{label}</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={draft[key]}
                  onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
                  className={`${inputClass} resize-y`}
                />
              </label>
            ))}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save story"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading your stories...</p>
        ) : stories.length === 0 && !draft ? (
          <div className={`${cardClass} space-y-3`}>
            <h2 className="font-bold text-slate-900 dark:text-white">Start with one of these</h2>
            <div className="flex flex-wrap gap-2">
              {PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setDraft({ ...EMPTY_STORY, title: prompt })}
                  className="rounded-full border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          stories.map((story) => (
            <details key={story.id} className={cardClass}>
              <summary className="cursor-pointer font-bold text-slate-900 dark:text-white">
                {story.title}
              </summary>
              <dl className="mt-4 space-y-3 text-sm">
                {FIELDS.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
                    <dd className="mt-1 whitespace-pre-wrap">{story[key] || "Not written yet"}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDraft(story);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400"
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(story)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </details>
          ))
        )}
      </div>
    </div>
  );
}
