import { useEffect, useState } from "react";
import RoleCard from "./RoleCard";
import { Search, Compass } from "lucide-react";
import { apiFetch } from "../api";

function RoleGrid({ embedded = false }) {
  const [roles, setRoles] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    apiFetch("/roles")
      .then((res) => {
        if (!res.ok) throw new Error("Could not load roles.");
        return res.json();
      })
      .then((data) => {
        setRoles(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load roles", err);
        setLoadError("Could not load interview roles. Refresh the page to try again.");
        setLoading(false);
      });
  }, []);

  const filteredRoles = roles.filter((role) =>
    role.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (role.description && role.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className={embedded ? "" : "min-h-screen pt-24 pb-20 px-6 max-w-7xl mx-auto"}>
      {/* Header if not embedded */}
      {!embedded && (
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60 mb-4">
            <Compass size={14} /> Career Tracks
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Choose Your Interview Role
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-3 text-base leading-relaxed">
            Practice with real-time AI interview simulations customized to your domain and technical depth.
          </p>
        </div>
      )}

      {/* Search Bar */}
      <div className="mb-8 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search roles (e.g. Frontend, Backend, Machine Learning)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition shadow-sm"
          />
        </div>
        <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">
          Showing {filteredRoles.length} available {filteredRoles.length === 1 ? "track" : "tracks"}
        </span>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 h-64 animate-pulse"
            />
          ))}
        </div>
      ) : loadError ? (
        <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">{loadError}</p>
      ) : filteredRoles.length === 0 ? (
        <div className="text-center py-12 bg-white/60 dark:bg-slate-900/60 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
          <p className="text-slate-600 dark:text-slate-400 text-sm">
            No matching interview roles found for "{searchTerm}".
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredRoles.map((role) => (
            <RoleCard key={role.id} role={role} />
          ))}
        </div>
      )}
    </div>
  );
}

export default RoleGrid;