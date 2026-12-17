import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import { apiFetch } from "../api";
import { daysUntil, formatDate } from "../utils/dates";

const WINDOW_DAYS = 14;

// Deadlines only matter before applying; interview dates until there is a result.
function upcoming(applications) {
  return applications
    .flatMap((item) => [
      item.status === "saved" || item.status === "online_test"
        ? { item, label: "Deadline", date: item.deadline }
        : null,
      item.status !== "offer" && item.status !== "rejected"
        ? { item, label: "Interview", date: item.interview_date }
        : null,
    ])
    .filter((event) => event?.date && daysUntil(event.date) >= 0 && daysUntil(event.date) <= WINDOW_DAYS)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export default function ComingUp() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);

  useEffect(() => {
    let active = true;
    apiFetch("/applications")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (active) setEvents(upcoming(data.applications));
      })
      .catch((err) => console.error("Failed to load upcoming dates", err));
    return () => {
      active = false;
    };
  }, []);

  if (!events.length) return null;

  return (
    <section className="space-y-3 rounded-3xl border border-amber-200 bg-amber-50/60 p-5 sm:p-7 dark:border-amber-900/60 dark:bg-amber-950/20">
      <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white">
        <CalendarClock size={20} className="text-amber-600" /> Coming up
      </h2>
      {events.map(({ item, label, date }) => (
        <button
          key={`${item.id}-${label}`}
          type="button"
          onClick={() => navigate("/applications")}
          className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 text-left text-sm dark:bg-slate-900"
        >
          <span>
            <span className="font-bold text-slate-900 dark:text-white">{item.company}</span> · {label}
          </span>
          <span className="font-semibold text-amber-700 dark:text-amber-300">
            {formatDate(date)} ({daysUntil(date) === 0 ? "today" : `in ${daysUntil(date)} days`})
          </span>
        </button>
      ))}
    </section>
  );
}
