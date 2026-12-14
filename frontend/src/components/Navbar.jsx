import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import useUser from "../context/UserContext";
import useTheme from "../context/ThemeContext";
import {
  Sun,
  Moon,
  FolderClock,
  BookMarked,
  Target,
  Briefcase,
  Settings2,
  Terminal,
  Calculator,
  Building2,
  CalendarDays,
  FileText,
  Library,
  TrendingUp,
  LogOut,
  LayoutDashboard,
  Sparkles,
  ChevronDown,
} from "lucide-react";
import { apiFetch } from "../api";

function Navbar({ isLoggingOut, setIsLoggingOut }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { userName, setUserName, isAdmin } = useUser();
  const { theme, toggleTheme } = useTheme();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setDropdownOpen(false);

    try {
      const res = await apiFetch("/logout", {
        method: "POST",
      });

      const data = await res.json();

      if (data.success) {
        setUserName("");
        navigate("/login");
      }
    } catch (err) {
      console.error("Logout error", err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const practiceLinks = [
    { label: "Coding", path: "/coding", icon: Terminal },
    { label: "Aptitude", path: "/aptitude", icon: Calculator },
    { label: "Company Prep", path: "/companies", icon: Building2 },
    { label: "Question Bank", path: "/questions", icon: Library },
    { label: "Resume Mock", path: "/mock", icon: FileText },
    { label: "Weak Spots", path: "/review", icon: Target },
    { label: "Story Bank", path: "/stories", icon: BookMarked },
  ];
  // An entry with "children" is a menu on wide screens.
  const navItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard },
    { label: "Practice", icon: Sparkles, children: practiceLinks },
    { label: "Applications", path: "/applications", icon: Briefcase },
    { label: "Events", path: "/events", icon: CalendarDays },
    { label: "Progress", path: "/progress", icon: TrendingUp },
    { label: "History", path: "/past-interviews", icon: FolderClock },
  ];
  const allLinks = navItems.flatMap((item) => item.children || [item]);
  // Admin lives in the account menu only, to keep the top bar short.
  if (isAdmin) allLinks.push({ label: "Admin", path: "/admin", icon: Settings2 });

  const linkClass = (isActive) =>
    `flex items-center gap-2 whitespace-nowrap px-3.5 py-1.5 rounded-xl text-sm font-medium transition duration-150 ${
      isActive
        ? "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-semibold shadow-sm"
        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/70 dark:hover:bg-slate-800/60"
    }`;

  const firstLetter = userName ? userName[0].toUpperCase() : "U";

  return (
    <nav className="fixed top-0 left-0 w-full z-50 flex items-center justify-between px-6 md:px-10 py-3.5 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors duration-200">
      {/* Brand */}
      <div className="flex items-center gap-4 xl:gap-8">
        <div
          onClick={() => navigate("/")}
          className="flex items-center gap-2.5 cursor-pointer group select-none"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition duration-200">
            <Sparkles size={18} />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-700 dark:from-white dark:via-indigo-200 dark:to-slate-300 bg-clip-text text-transparent">
            Persona
          </span>
          <span className="text-[10px] lg:hidden xl:inline uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
            AI Prep
          </span>
        </div>

        {/* Navigation Tabs */}
        <div className="hidden lg:flex items-center gap-1.5">
          {navItems.map(({ label, path, icon: Icon, children }) =>
            children ? (
              <div
                key={label}
                className="relative"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setPracticeOpen(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setPracticeOpen(false);
                }}
              >
                <button
                  type="button"
                  aria-expanded={practiceOpen}
                  onClick={() => setPracticeOpen((open) => !open)}
                  className={linkClass(children.some((child) => child.path === location.pathname))}
                >
                  <Icon size={16} className="hidden xl:block" />
                  <span>{label}</span>
                  <ChevronDown size={14} />
                </button>
                {practiceOpen && (
                  <div className="absolute left-0 top-11 z-50 w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    {children.map((child) => (
                      <Link
                        key={child.path}
                        to={child.path}
                        onClick={() => setPracticeOpen(false)}
                        className={linkClass(location.pathname === child.path)}
                      >
                        <child.icon size={16} /> {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <Link key={path} to={path} className={linkClass(location.pathname === path)}>
                <Icon size={16} className="hidden xl:block" />
                <span>{label}</span>
              </Link>
            ),
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          type="button"
          aria-label="Toggle Theme"
          className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800 transition shadow-sm"
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? (
            <Sun size={18} className="text-amber-400 hover:rotate-45 transition-transform" />
          ) : (
            <Moon size={18} className="text-slate-700 hover:-rotate-12 transition-transform" />
          )}
        </button>

        {/* User Profile & Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full border border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-700 flex items-center justify-center text-white text-sm font-bold shadow-sm">
              {firstLetter}
            </div>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[100px] truncate hidden sm:inline lg:hidden xl:inline">
              {userName || "Account"}
            </span>
            <ChevronDown size={14} className="text-slate-400" />
          </button>

          {/* Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-12 w-52 max-h-[75vh] overflow-y-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl shadow-slate-900/10 p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider">Signed in as</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{userName || "User"}</p>
              </div>

              {allLinks.map(({ label, path, icon: Icon }) => (
                <button
                  key={path}
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate(path);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                >
                  <Icon size={15} /> {label}
                </button>
              ))}

              <button
                onClick={() => {
                  toggleTheme();
                }}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
              >
                <span className="flex items-center gap-2.5">
                  {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                  Theme
                </span>
                <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  {theme}
                </span>
              </button>

              <div className="h-px bg-slate-100 dark:bg-slate-800 my-1" />

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition disabled:opacity-60"
              >
                <LogOut size={15} /> {isLoggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;