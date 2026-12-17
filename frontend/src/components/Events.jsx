import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ExternalLink } from "lucide-react";
import { apiFetch } from "../api";
import { daysUntil, formatDate, todayISO } from "../utils/dates";

export default function Events() {
  const navigate = useNavigate();
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState({ id: "", text: "" });
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/events")
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (active) setEvents(data.events);
      })
      .catch(() => {
        if (active) setError("Could not load events. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const post = async (event, path, body, success) => {
    setBusy(event.id);
    setError("");
    setMessage({ id: "", text: "" });
    try {
      const res = await apiFetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setMessage({ id: event.id, text: success });
    } catch (postError) {
      setError(postError.message || "Could not do that.");
    } finally {
      setBusy("");
    }
  };

  const save = (event) => {
    const deadline = event.registration_deadline;
    post(
      event,
      "/applications",
      {
        company: event.company || event.title,
        role: event.title.slice(0, 100),
        status: "saved",
        deadline: deadline && deadline >= todayISO() ? deadline : "",
        interview_date: event.date,
        link: event.link || "",
        notes: "",
      },
      "Saved to Applications.",
    );
  };

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-4">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <CalendarDays className="text-indigo-500" /> Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Campus drives, internship openings and hackathons added by your admin.
          </p>
        </header>

        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {!events ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : events.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500 dark:border-slate-800">
            No upcoming events yet. You can still make a countdown plan from Company Prep or your Applications.
          </p>
        ) : (
          events.map((event) => (
            <article key={event.id} className="space-y-3 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{event.kind}</p>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{event.title}</h2>
                <p className="text-sm text-slate-500">
                  {event.company && `${event.company} · `}
                  {formatDate(event.date)} ({daysUntil(event.date)} days left)
                  {event.registration_deadline && ` · Register by ${formatDate(event.registration_deadline)}`}
                </p>
              </div>
              <p className="whitespace-pre-wrap text-sm">{event.description}</p>
              <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                <button
                  type="button"
                  disabled={busy === event.id}
                  onClick={() => post(event, "/prep-plans", { event_id: event.id }, "Countdown plan created. See Today's Preparation on the dashboard.")}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-white disabled:opacity-60"
                >
                  Prepare for this
                </button>
                <button type="button" disabled={busy === event.id} onClick={() => save(event)} className="rounded-xl border border-slate-200 px-4 py-2 disabled:opacity-60 dark:border-slate-700">
                  Save to Applications
                </button>
                <button type="button" onClick={() => navigate("/companies")} className="text-slate-500">
                  Company Prep
                </button>
                {event.link && (
                  <a href={event.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                    <ExternalLink size={14} /> Details
                  </a>
                )}
              </div>
              {message.id === event.id && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{message.text}</p>}
            </article>
          ))
        )}
      </div>
    </div>
  );
}
