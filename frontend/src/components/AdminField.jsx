const inputClass =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800";

export default function AdminField({ field, options, value, onChange }) {
  const { label, type, hint, required = true, rows = 4 } = field;

  if (type === "checkbox") {
    return (
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />
        {label}
      </label>
    );
  }

  const shared = {
    value,
    required,
    onChange: (event) => onChange(event.target.value),
    className: inputClass,
  };

  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold">{label}</span>
      {type === "select" ? (
        <select {...shared}>
          <option value="" disabled>Choose...</option>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : type === "textarea" ? (
        <textarea {...shared} rows={rows} className={`${inputClass} resize-y ${field.mono ? "font-mono" : ""}`} />
      ) : (
        <input {...shared} type={type || "text"} />
      )}
      {hint && <span className="block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}
