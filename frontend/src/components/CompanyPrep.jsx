import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, Trash2 } from "lucide-react";
import { apiFetch } from "../api";
import { daysUntil, formatDate, todayISO } from "../utils/dates";

const ROUND_LABELS = { aptitude: "Aptitude", coding: "Coding", technical: "Technical", hr: "HR" };
const cardClass =
  "rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/90";
const inputClass =
  "rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800";

async function loadJson(path) {
  const res = await apiFetch(path);
  if (!res.ok) throw new Error();
  return res.json();
}

export default function CompanyPrep() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState(null);
  const [plans, setPlans] = useState([]);
  const [roles, setRoles] = useState([]);
  const [dates, setDates] = useState({});
  const [roleId, setRoleId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPlans = useCallback(
    () => loadJson("/prep-plans").then((data) => setPlans(data.plans)),
    [],
  );

  useEffect(() => {
    let active = true;
    Promise.all([loadJson("/companies"), loadJson("/prep-plans"), loadJson("/roles")])
      .then(([companyData, planData, roleData]) => {
        if (!active) return;
        setCompanies(companyData.companies);
        setPlans(planData.plans);
        setRoles(roleData);
      })
      .catch(() => {
        if (active) setError("Could not load company preparation. Refresh the page to try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const createPlan = async (company) => {
    setError("");
    setMessage("");
    try {
      const res = await apiFetch("/prep-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company_id: company.id, target_date: dates[company.id] || "" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      await loadPlans();
      setMessage(`Plan created with ${data.tasks} tasks. They appear in Today's Preparation on the dashboard.`);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (createError) {
      setError(createError.message || "Could not create the plan.");
    }
  };

  const removePlan = async (plan) => {
    if (!window.confirm(`Delete the plan "${plan.title}" and its tasks?`)) return;
    setError("");
    try {
      const res = await apiFetch(`/prep-plans/${plan.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      await loadPlans();
    } catch {
      setError("Could not delete that plan.");
    }
  };

  const roadmapFor = (company) => {
    const query = new URLSearchParams({ company: company.name, date: dates[company.id] || "" });
    navigate(`/role/${roleId}?${query}`);
  };

  return (
    <div className="min-h-screen px-4 pb-24 pt-24 sm:px-6 md:px-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <header>
          <h1 className="flex items-center gap-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            <Building2 className="text-indigo-500" /> Company Prep
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick a company and your test date to get daily tasks counting down to it.
          </p>
        </header>

        {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{message}</p>}
        {error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

        {plans.length > 0 && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Your plans</h2>
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <span>
                  <b>{plan.title}</b> · {formatDate(plan.target_date)}
                  {daysUntil(plan.target_date) >= 0 && ` (${daysUntil(plan.target_date)} days left)`}
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{plan.done}/{plan.total} done</span>
                  <button type="button" onClick={() => removePlan(plan)} aria-label={`Delete plan ${plan.title}`} className="text-rose-600">
                    <Trash2 size={15} />
                  </button>
                </span>
              </div>
            ))}
          </section>
        )}

        {!companies ? (
          !error && <p className="text-sm text-slate-500">Loading...</p>
        ) : (
          <>
            <label className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">Role for a longer AI roadmap</span>
              <select value={roleId} onChange={(event) => setRoleId(event.target.value)} className={inputClass}>
                <option value="">Choose a role...</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.title}</option>
                ))}
              </select>
            </label>
            {companies.map((company) => (
              <article key={company.id} className={`${cardClass} space-y-3`}>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{company.name}</h2>
                <p className="text-sm">{company.description}</p>
                <div className="flex flex-wrap gap-2 text-xs font-semibold">
                  {company.rounds.map((round) => (
                    <span key={round} className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {ROUND_LABELS[round]} round
                    </span>
                  ))}
                </div>
                {company.topics.length > 0 && <p className="text-xs text-slate-500">Focus: {company.topics.join(", ")}</p>}
                {company.notes && <p className="whitespace-pre-wrap text-xs text-slate-500">{company.notes}</p>}
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="date"
                    min={todayISO()}
                    value={dates[company.id] || ""}
                    onChange={(event) => setDates((current) => ({ ...current, [company.id]: event.target.value }))}
                    aria-label={`Date of your ${company.name} test or interview`}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => createPlan(company)}
                    disabled={!dates[company.id]}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    Create countdown plan
                  </button>
                  <button
                    type="button"
                    onClick={() => roadmapFor(company)}
                    disabled={!roleId}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold disabled:opacity-60 dark:border-slate-700"
                  >
                    Build AI roadmap
                  </button>
                </div>
              </article>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
