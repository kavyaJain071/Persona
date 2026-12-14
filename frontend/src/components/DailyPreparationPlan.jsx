import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ListTodo,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../api";
import { formatDate } from "../utils/dates";

async function fetchPreparationTasks() {
  const response = await apiFetch("/preparation-tasks");
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Could not load today's preparation plan.");
  }
  return data;
}

function TaskDetails({ task }) {
  const sections = [
    ["What to study", task.what_to_study],
    ["Key concepts", task.key_concepts],
    ["Interview focus", task.interview_focus],
    ["Common mistakes", task.common_mistakes],
  ].filter(([, items]) => items.length > 0);

  if (!sections.length) return null;

  return (
    <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-800/70">
      <summary className="cursor-pointer text-sm font-semibold text-slate-700 dark:text-slate-200">
        View study checklist
      </summary>
      <div className="mt-3 space-y-3">
        {sections.map(([title, items]) => (
          <div key={title}>
            <h5 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {title}
            </h5>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              {items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

function DailyPreparationPlan() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [upcomingDate, setUpcomingDate] = useState(null);
  const [hasRoadmaps, setHasRoadmaps] = useState(false);
  const [today, setToday] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingTaskId, setSavingTaskId] = useState(null);
  const [rescheduleDates, setRescheduleDates] = useState({});

  const applyTaskData = useCallback((data) => {
    setTasks(data.tasks || []);
    setUpcomingTasks(data.upcoming_tasks || []);
    setUpcomingDate(data.upcoming_date || null);
    setHasRoadmaps(Boolean(data.has_roadmaps));
    setToday(data.today || "");
  }, []);

  const loadTasks = useCallback(async () => {
    try {
      applyTaskData(await fetchPreparationTasks());
      setError("");
    } catch (loadError) {
      console.error("Failed to load daily preparation tasks", loadError);
      setError(loadError.message || "Could not load today's preparation plan.");
    } finally {
      setLoading(false);
    }
  }, [applyTaskData]);

  useEffect(() => {
    let active = true;
    fetchPreparationTasks()
      .then((data) => {
        if (active) {
          applyTaskData(data);
          setError("");
        }
      })
      .catch((loadError) => {
        console.error("Failed to load daily preparation tasks", loadError);
        if (active) {
          setError(loadError.message || "Could not load today's preparation plan.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyTaskData]);

  const updateTask = async (task, action, scheduledDate) => {
    setSavingTaskId(task.id);
    setError("");
    try {
      const response = await apiFetch(`/preparation-tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ...(scheduledDate ? { scheduled_date: scheduledDate } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Could not update this preparation task.");
      }
      await loadTasks();
    } catch (updateError) {
      console.error("Failed to update daily preparation task", updateError);
      setError(updateError.message || "Could not update this preparation task.");
    } finally {
      setSavingTaskId(null);
    }
  };

  const replan = async () => {
    setSavingTaskId("replan");
    setError("");
    try {
      const response = await apiFetch("/preparation-tasks/replan", { method: "POST" });
      if (!response.ok) throw new Error("Could not replan your tasks.");
      await loadTasks();
    } catch (replanError) {
      setError(replanError.message || "Could not replan your tasks.");
    } finally {
      setSavingTaskId(null);
    }
  };

  const startTask = async (task) => {
    if (task.task_type === "prep") {
      navigate(task.link);
      return;
    }
    if (task.task_type !== "mock_interview") {
      navigate(`/roadmap/${task.roadmap_id}`);
      return;
    }

    setSavingTaskId(task.id);
    setError("");
    try {
      const response = await apiFetch("/generate-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roadmap_id: task.roadmap_id,
          step_number: task.step_number,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not start this mock interview.");
      }
      navigate(`/interview/${data.session_id}`);
    } catch (startError) {
      console.error("Failed to start preparation interview", startError);
      setError(startError.message || "Could not start this mock interview.");
    } finally {
      setSavingTaskId(null);
    }
  };

  const renderTask = (task) => (
    <article
      key={task.id}
      className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
        <span>{task.roadmap_title}</span>
        <span aria-hidden="true">·</span>
        <span>{task.task_type === "prep" ? "Countdown plan" : `Step ${task.step_number}`}</span>
        {task.is_overdue && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
            Carried forward
          </span>
        )}
      </div>
      <h4 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{task.title}</h4>
      {task.objective && (
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {task.objective}
        </p>
      )}
      <TaskDetails task={task} />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => startTask(task)}
          disabled={savingTaskId === task.id}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {task.task_type === "mock_interview" ? "Start mock interview" : task.task_type === "prep" ? "Open" : "Open roadmap"}
          <ArrowRight size={15} />
        </button>
        {task.topic_index != null && (
          <button
            type="button"
            onClick={() => navigate(
              `/roadmap/${task.roadmap_id}/practice/${task.step_number}/${task.topic_index}`,
            )}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            <BookOpen size={15} />
            Practice cards
          </button>
        )}
        {task.task_type !== "mock_interview" && (
          <button
            type="button"
            onClick={() => updateTask(task, "complete")}
            disabled={savingTaskId === task.id}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
          >
            <CheckCircle2 size={15} />
            Mark complete
          </button>
        )}
      </div>
      <details className="mt-2">
        <summary className="w-fit cursor-pointer text-sm font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300">
          Reschedule
        </summary>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="date"
            min={today}
            value={
              rescheduleDates[task.id] ??
              (task.scheduled_date < today ? today : task.scheduled_date)
            }
            onChange={(event) => setRescheduleDates((current) => ({
              ...current,
              [task.id]: event.target.value,
            }))}
            aria-label={`Reschedule ${task.title}`}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          />
          <button
            type="button"
            onClick={() => updateTask(
              task,
              "reschedule",
              rescheduleDates[task.id] ??
                (task.scheduled_date < today ? today : task.scheduled_date),
            )}
            disabled={savingTaskId === task.id}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Save date
          </button>
        </div>
      </details>
    </article>
  );

  return (
    <section className="space-y-5 rounded-3xl border border-indigo-100 bg-indigo-50/60 p-5 sm:p-7 dark:border-indigo-950 dark:bg-indigo-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            <Sparkles size={14} />
            Personalized routine
          </div>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
            Today&apos;s Preparation
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Small next steps from your roadmap, adjusted to your study schedule.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm dark:bg-slate-900 dark:text-slate-300">
          <CalendarDays size={16} />
          {today ? formatDate(today) : "Your plan"}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-3 rounded-2xl bg-white p-5 text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <Clock3 size={18} />
          Loading your preparation tasks...
        </div>
      ) : tasks.length ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {tasks.length} task{tasks.length === 1 ? "" : "s"} due or carried forward
          </p>
          {tasks.some((task) => task.is_overdue) && (
            <button
              type="button"
              onClick={replan}
              disabled={savingTaskId === "replan"}
              className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              Behind schedule? Replan from today
            </button>
          )}
          {tasks.map(renderTask)}
        </div>
      ) : upcomingTasks.length ? (
        <div className="space-y-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300">
            <Clock3 size={16} />
            Nothing due today. Your next study session is {formatDate(upcomingDate)}.
          </p>
          {upcomingTasks.map(renderTask)}
        </div>
      ) : (
        <div className="rounded-2xl bg-white p-6 text-center dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
            <ListTodo size={22} />
          </div>
          <h3 className="mt-3 font-bold text-slate-900 dark:text-white">
            {hasRoadmaps ? "You're all caught up" : "Start with a personalized roadmap"}
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-sm text-slate-500 dark:text-slate-400">
            {hasRoadmaps
              ? "You have no remaining tasks. Return to your roadmap whenever you're ready for another practice round."
              : "Choose a role and Persona will turn your preparation roadmap into manageable study and interview tasks."}
          </p>
          <button
            type="button"
            onClick={() => document.getElementById("explore-roles-section")?.scrollIntoView({ behavior: "smooth" })}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <BookOpen size={16} />
            Explore role tracks
          </button>
        </div>
      )}
    </section>
  );
}

export default DailyPreparationPlan;
