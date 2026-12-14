import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { apiFetch } from "../api";
import { formatDate } from "../utils/dates";

const ratingOptions = [
  { value: "again", label: "Again" },
  { value: "hard", label: "Hard" },
  { value: "good", label: "Good" },
  { value: "easy", label: "Easy" },
];

export default function TopicPracticePage() {
  const navigate = useNavigate();
  const { id, stepNumber, topicIndex } = useParams();
  const [practice, setPractice] = useState(null);
  const [cards, setCards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [nextReviewOn, setNextReviewOn] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadPractice() {
      try {
        const response = await apiFetch("/topic-practice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roadmap_id: Number(id),
            step_number: Number(stepNumber),
            topic_index: Number(topicIndex),
          }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load topic practice.");
        }
        if (active) {
          setPractice(data);
          setCards(data.cards || []);
          setNextReviewOn(data.next_review_on || null);
          setError("");
        }
      } catch (loadError) {
        console.error("Failed to load topic practice", loadError);
        if (active) setError(loadError.message || "Could not load topic practice.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPractice();
    return () => {
      active = false;
    };
  }, [id, stepNumber, topicIndex]);

  const currentCard = cards[cardIndex];

  const submitRating = async (rating) => {
    if (!currentCard || saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch(
        `/topic-practice/cards/${currentCard.id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Could not save your review.");
      }

      const remainingCards = cards.filter((_, index) => index !== cardIndex);
      if (rating === "again") {
        remainingCards.splice(cardIndex, 0, {
          ...currentCard,
          due_on: data.due_on,
        });
      }

      setCards(remainingCards);
      setAnswer("");
      setRevealed(false);
      setNextReviewOn(data.next_review_on || null);
      setCardIndex(
        rating === "again" && remainingCards.length > 1
          ? (cardIndex + 1) % remainingCards.length
          : 0,
      );
    } catch (reviewError) {
      console.error("Failed to save topic review", reviewError);
      setError(reviewError.message || "Could not save your review.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen px-4 pt-32 text-center text-slate-500 dark:text-slate-400">
        Loading your topic practice...
      </main>
    );
  }

  const returnToRoadmap = () => navigate(`/roadmap/${id}`);

  return (
    <main className="min-h-screen px-4 pb-20 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <button
          type="button"
          onClick={returnToRoadmap}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
        >
          <ArrowLeft size={16} /> Back to roadmap
        </button>

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </p>
        )}

        {practice && (
          <section className="space-y-5 rounded-3xl border border-indigo-100 bg-indigo-50/60 p-6 dark:border-indigo-950 dark:bg-indigo-950/20 sm:p-8">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                <BookOpen size={22} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  {practice.roadmap_title} · Step {practice.step_number}
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {practice.topic_name} practice
                </h1>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Try to recall your answer before revealing the reference. Rate how well you remembered it to schedule the next review.
                </p>
              </div>
            </div>

            {currentCard ? (
              <article className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900 sm:p-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {currentCard.practice_type}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Card {cardIndex + 1} of {cards.length}
                  </span>
                </div>
                <h2 className="mt-4 text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
                  {currentCard.question}
                </h2>
                <label className="mt-5 block text-sm font-semibold text-slate-700 dark:text-slate-200" htmlFor="practice-answer">
                  Your answer
                </label>
                <textarea
                  id="practice-answer"
                  value={answer}
                  onChange={(event) => setAnswer(event.target.value)}
                  rows={5}
                  placeholder="Write or outline your answer from memory..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />

                {!revealed ? (
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    <Sparkles size={16} /> Reveal reference answer
                  </button>
                ) : (
                  <div className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/80">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Reference answer
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                        {currentCard.reference_answer}
                      </p>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Key points
                      </h3>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                        {currentCard.expected_answer_points.map((point, index) => (
                          <li key={`${currentCard.id}-${index}`}>{point}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
                      {ratingOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => submitRating(option.value)}
                          disabled={saving}
                          className="rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            ) : (
              <div className="rounded-2xl bg-white p-6 text-center dark:bg-slate-900">
                <CheckCircle2 size={28} className="mx-auto text-emerald-500" />
                <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
                  {practice.total_cards ? "Review session complete" : "No practice cards yet"}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {practice.total_cards
                    ? `Your next review is scheduled for ${nextReviewOn ? formatDate(nextReviewOn) : "later"}.`
                    : "Open a topic from your roadmap to create a practice set."}
                </p>
                <button
                  type="button"
                  onClick={returnToRoadmap}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <RotateCcw size={15} /> Return to roadmap
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
