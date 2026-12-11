import { useEffect, useState } from "react";
import { BookOpen, RotateCcw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api";

export default function TopicReviewSummary() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/topic-practice/reviews")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load due topic reviews.");
        }
        if (active) setReviews(data.reviews || []);
      })
      .catch((loadError) => {
        console.error("Failed to load due topic reviews", loadError);
        if (active) setError(loadError.message || "Could not load due topic reviews.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-4 rounded-3xl border border-emerald-100 bg-emerald-50/60 p-5 dark:border-emerald-950 dark:bg-emerald-950/20 sm:p-7">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <RotateCcw size={20} />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">Spaced topic review</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Revisit practice cards when they are due to strengthen recall over time.
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </p>
      )}
      {loading ? (
        <p className="rounded-xl bg-white p-4 text-sm text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          Checking for due topic reviews...
        </p>
      ) : reviews.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {reviews.map((review) => (
            <article
              key={`${review.roadmap_id}-${review.step_number}-${review.topic_index}`}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {review.roadmap_title} · Step {review.step_number}
                </p>
                <h3 className="mt-1 font-bold text-slate-900 dark:text-white">{review.topic_name}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {review.due_count} card{review.due_count === 1 ? "" : "s"} due
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(
                  `/roadmap/${review.roadmap_id}/practice/${review.step_number}/${review.topic_index}`,
                )}
                aria-label={`Review ${review.topic_name}`}
                className="shrink-0 rounded-xl bg-emerald-600 p-3 text-white hover:bg-emerald-700"
              >
                <BookOpen size={17} />
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-white p-4 text-sm text-slate-600 dark:bg-slate-900 dark:text-slate-300">
          No topic reviews are due. Open a roadmap topic and start a practice set to build your review schedule.
        </p>
      )}
    </section>
  );
}
