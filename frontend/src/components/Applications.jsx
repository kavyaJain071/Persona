import { useEffect, useState } from "react";
import { Briefcase, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { apiFetch } from "../api";
import { daysUntil, formatDate } from "../utils/dates";

const STATUSES = [
  { value: "saved", label: "Saved" },
  { value: "applied", label: "Applied" },
  { value: "online_test", label: "Online test" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Rejected" },
];

const EMPTY = {
  company: "",
  role: "",
  status: "saved",
  deadline: "",
  interview_date: "",
  link: "",
  notes: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800";
const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";

export default function Applications() {
  const [items, setItems] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/applications")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) setItems(data.applications);
      })
      .catch(() => {
        if (active) setError("Could not load your applications. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const send = async (application) => {
    const res = await apiFetch(application.id ? `/applications/${application.id}` : "/applications", {
      method: application.id ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(application),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message);
    setItems((current) =>
      application.id
        ? current.map((item) => (item.id === application.id ? data.application : item))
        : [data.application, ...current],
    );
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await send(draft);
      setDraft(null);
    } catch (saveError) {
      setError(saveError.message || "Could not save this application.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (application, status) => {
    setError("");
    try {
      await send({ ...application, status });
    } catch (saveError) {
      setError(saveError.message || "Could not change the status.");
    }
  };

  const prepare = async (application) => {
    setError("");
    setNotice("");
    try {
      const res = await apiFetch("/prep-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ application_id: application.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setNotice(`Countdown plan for ${application.company} created. See Today's Preparation on the dashboard.`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (prepareError) {
      setError(prepareError.message || "Could not create the plan.");
    }
  };

  const remove = async (application) => {
    if (!window.confirm(`Delete the ${application.company} application? This cannot be undone.`)) return;
    setError("");
    try {
      const res = await apiFetch(`/applications/${application.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setItems((current) => current.filter((item) => item.id !== application.id));
    } catch {
      setError("Could not delete that application.");
    }
  };

  const field = (key, label, props = {}) => (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold">{label}</span>
      <input
        value={draft[key]}
        onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}
        className={inputClass}
        {...props}
      />
    </label>
  );

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
              <Briefcase className="text-indigo-500" /> Applications
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Keep every internship and job application, deadline and interview date in one place.
            </p>
          </div>
          {!draft && items && (
            <button
              type="button"
              onClick={() => setDraft(EMPTY)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus size={16} /> Add application
            </button>
          )}
        </header>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {notice && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{notice}</p>}

        {draft && (
          <form onSubmit={save} className={`${cardClass} space-y-4`}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {field("company", "Company", { required: true, maxLength: 100, autoFocus: true })}
              {field("role", "Role", { required: true, maxLength: 100, placeholder: "e.g. SDE Intern" })}
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold">Status</span>
                <select
                  value={draft.status}
                  onChange={(event) => setDraft({ ...draft, status: event.target.value })}
                  className={inputClass}
                >
                  {STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>{status.label}</option>
                  ))}
                </select>
              </label>
              {field("link", "Job link (optional)", { type: "url", maxLength: 500, placeholder: "https://" })}
              {field("deadline", "Apply or test deadline", { type: "date" })}
              {field("interview_date", "Interview date", { type: "date" })}
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">Notes</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={draft.notes}
                onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                className={`${inputClass} resize-y`}
              />
            </label>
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
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        )}

        {!items ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : items.length === 0 ? (
          !draft && (
            <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No applications yet. Add the first place you want to apply to, even if you have not applied.
            </p>
          )
        ) : (
          STATUSES.map((status) => {
            const group = items.filter((item) => item.status === status.value);
            if (!group.length) return null;
            return (
              <section key={status.value} className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {status.label} ({group.length})
                </h2>
                {group.map((item) => (
                  <article key={item.id} className={`${cardClass} space-y-3`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900 dark:text-white">{item.company}</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{item.role}</p>
                      </div>
                      <select
                        aria-label={`Status of ${item.company}`}
                        value={item.status}
                        onChange={(event) => changeStatus(item, event.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                      >
                        {STATUSES.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {item.deadline && <span>Deadline: {formatDate(item.deadline)}</span>}
                      {item.interview_date && <span>Interview: {formatDate(item.interview_date)}</span>}
                    </div>
                    {item.notes && <p className="whitespace-pre-wrap text-sm">{item.notes}</p>}
                    <div className="flex flex-wrap gap-4 text-xs font-semibold">
                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400"
                        >
                          <ExternalLink size={14} /> Open listing
                        </a>
                      )}
                      {[item.deadline, item.interview_date].some((day) => day && daysUntil(day) >= 0) && (
                        <button type="button" onClick={() => prepare(item)} className="text-indigo-600 dark:text-indigo-400">
                          Prepare for this
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(item);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400"
                      >
                        <Pencil size={14} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(item)}
                        className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400"
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}
