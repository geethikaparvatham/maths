import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu, Moon, RefreshCw, Sun } from "lucide-react";
import { SidebarNav } from "../components/SidebarNav.jsx";
import { StatusBadge } from "../components/StatusBadge.jsx";
import { FOUR_METHOD_CONFIGS } from "../data/mathContent.js";

function getRouteHeader(pathname) {
  if (pathname === "/") return { crumb: "Dashboard", title: "Home" };
  if (pathname === "/solver") return { crumb: "Equation Solving", title: "Equation Solver" };
  if (pathname.startsWith("/methods/")) {
    const id = pathname.slice("/methods/".length);
    const cfg = FOUR_METHOD_CONFIGS.find((c) => c.id === id);
    if (cfg) return { crumb: `Four Solving Methods / ${cfg.badge}`, title: cfg.name };
  }
  if (pathname === "/graphs") return { crumb: "Analysis", title: "Graph Analysis" };
  if (pathname === "/about") return { crumb: "Workspace", title: "About Project" };
  return { crumb: "Workspace", title: "Smart Solver" };
}

/**
 * Shared layout: fixed 250px white sidebar + minimal white top header
 * with API status, refresh, and light/dark mode toggle.
 */
export function MainLayout({ apiStatus, onRefreshApi, children }) {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    try {
      return window.localStorage.getItem("smart-solver-theme") === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      window.localStorage.setItem("smart-solver-theme", isDark ? "dark" : "light");
    } catch {
      // Ignore storage errors.
    }
  }, [isDark]);

  const { crumb, title } = getRouteHeader(location.pathname);

  return (
    <div className="flex min-h-screen bg-[#F0F9FF] text-[#0C4A6E]">
      <SidebarNav
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#DCE9F2] bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#E2EDF5] bg-white text-[#0C4A6E] hover:bg-[#F0F9FF] hover:text-[#0284C7] lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <div className="hidden items-center gap-1.5 text-[11px] font-medium text-[#64748B] sm:flex">
                <span>Smart Solver</span>
                <span className="text-slate-300">/</span>
                <span className="text-[#0284C7]">{crumb}</span>
              </div>
              <h1 className="truncate text-[16.5px] font-semibold leading-tight tracking-[-0.015em] text-[#0C4A6E]">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <StatusBadge status={apiStatus} theme={isDark ? "dark" : "light"} />
            <button
              type="button"
              onClick={onRefreshApi}
              title="Check backend connection"
              aria-label="Check backend connection"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#E2EDF5] bg-white text-[#64748B] transition-colors hover:border-[#BAE6FD] hover:bg-[#F0F9FF] hover:text-[#0284C7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]/30"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${apiStatus === "loading" ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => setIsDark((v) => !v)}
              title={isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              aria-pressed={isDark}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#E2EDF5] bg-white text-[#64748B] transition-colors hover:border-[#BAE6FD] hover:bg-[#F0F9FF] hover:text-[#0284C7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]/30"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 bg-[#F0F9FF] px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>

        <footer className="border-t border-[#DCE9F2] bg-white px-4 py-3 text-[11px] text-[#64748B] sm:px-6 lg:px-8">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2">
            <span>Smart Equation Solver &amp; Graph Analyzer</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
