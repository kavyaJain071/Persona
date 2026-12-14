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

  if (type === "cases") {
    const change = (index, key, next) =>
      onChange(value.map((item, at) => (at === index ? { ...item, [key]: next } : item)));
    return (
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold">{label}</legend>
        {value.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            {["input", "output"].map((key) => (
              <textarea
                key={key}
                rows={3}
                value={item[key]}
                aria-label={`${label} ${index + 1} ${key}`}
                placeholder={key}
                onChange={(event) => change(index, key, event.target.value)}
                className={`${inputClass} font-mono text-xs`}
              />
            ))}
            <button
              type="button"
              onClick={() => onChange(value.filter((_, at) => at !== index))}
              className="text-xs font-semibold text-rose-600"
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...value, { input: "", output: "" }])}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400"
        >
          Add case
        </button>
      </fieldset>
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
