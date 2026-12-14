// Helpers for the "YYYY-MM-DD" strings the API uses. They are parsed as local
// dates: new Date("2026-01-05") would be UTC and can shift by a day.
const parseISO = (value) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const todayISO = () => {
  const now = new Date();
  const pad = (number) => String(number).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const daysUntil = (value) =>
  Math.round((parseISO(value) - parseISO(todayISO())) / 86_400_000);

export const formatDate = (value) =>
  parseISO(value).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
