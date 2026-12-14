import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Flame } from "lucide-react";
import { apiFetch } from "../api";

export default function StreakBadge() {
  const [streak, setStreak] = useState(null);

  useEffect(() => {
    let active = true;
    apiFetch("/progress")
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        if (active) setStreak(data.streak);
      })
      .catch((err) => console.error("Failed to load streak", err));
    return () => {
      active = false;
    };
  }, []);

  if (!streak) return null;

  return (
    <Link
      to="/progress"
      className="flex w-fit items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/15"
    >
      <Flame size={16} className="text-amber-300" />
      {streak.current ? `${streak.current} day streak` : "Start a streak today"}
    </Link>
  );
}
