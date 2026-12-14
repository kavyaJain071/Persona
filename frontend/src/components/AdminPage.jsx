import { useEffect, useState } from "react";
import { EyeOff, Pencil, Plus, Settings2 } from "lucide-react";
import { apiFetch } from "../api";
import useUser from "../context/UserContext";
import NotFound from "./NotFound";
import { ADMIN_SECTIONS } from "./adminSections";
import AdminField from "./AdminField";

const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";

// The key on <Section> resets the form and list when the tab changes.
export default function AdminPage() {
  const { isAdmin } = useUser();
  const [section, setSection] = useState(ADMIN_SECTIONS[0]);

  if (!isAdmin) return <NotFound />;

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Settings2 className="text-indigo-500" /> Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage what students see. Hide an entry to remove it without breaking saved work.
          </p>
        </header>
        <div className="flex flex-wrap gap-2">
          {ADMIN_SECTIONS.map((item) => (
            <button
              key={item.name}
              type="button"
              aria-pressed={item.name === section.name}
              onClick={() => setSection(item)}
              className={`rounded-xl border px-4 py-2 text-sm font-semibold ${
                item.name === section.name
                  ? "border-indigo-600 bg-indigo-600 text-white"
                  : "border-slate-200 dark:border-slate-700"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Section key={section.name} section={section} />
      </div>
    </div>
  );
}

function Section({ section }) {
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch(`/admin/${section.name}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.message);
        if (active) setData(body);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || "Could not load this list.");
      });
    return () => {
      active = false;
    };
  }, [section.name]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await apiFetch(`/admin/${section.name}${draft.id != null ? `/${draft.id}` : ""}`, {
        method: draft.id != null ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(section.fromForm(draft)),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.message);
      setData((current) => ({
        ...current,
        items:
          draft.id != null
            ? current.items.map((item) => (item.id === draft.id ? body.item : item))
            : [body.item, ...current.items],
      }));
      setDraft(null);
    } catch (saveError) {
      setError(saveError.message || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const open = (item) => {
    setError("");
    setDraft(section.toForm(item));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const items = (data?.items || []).filter((item) =>
    section.title(item).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
      {draft ? (
        <form onSubmit={save} className={`${cardClass} space-y-4`}>
          {section.fields.map((field) => (
            <AdminField
              key={field.key}
              field={field}
              options={field.options || data.options[field.key]}
              value={draft[field.key]}
              onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
            />
          ))}
          <AdminField
            field={{ key: "active", label: "Visible to students", type: "checkbox" }}
            value={draft.active}
            onChange={(value) => setDraft((current) => ({ ...current, active: value }))}
          />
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
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : !data ? (
        !error && <p className="text-sm text-slate-500">Loading...</p>
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              aria-label="Search"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={() => open(null)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus size={16} /> Add
            </button>
          </div>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => open(item)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left text-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="min-w-0">
                <span className="block truncate font-bold">{section.title(item)}</span>
                <span className="block truncate text-xs text-slate-500">{section.subtitle(item)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
                {!item.active && (
                  <>
                    <EyeOff size={14} /> Hidden
                  </>
                )}
                <Pencil size={14} />
              </span>
            </button>
          ))}
        </>
      )}
    </div>
  );
}
