import { NavLink } from "react-router-dom";
import {
  Activity,
  Calculator,
  GitBranch,
  Home,
  Info,
  Layers,
  LineChart,
  PanelLeftClose,
  PanelLeftOpen,
  Sigma,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo.jsx";

const SIDEBAR_GROUPS = [
  {
    title: "Dashboard",
    items: [{ to: "/", label: "Home", icon: Home, end: true }],
  },
  {
    title: "Equation Solving",
    items: [{ to: "/solver", label: "Equation Solver", icon: Calculator }],
  },
  {
    title: "Four Solving Methods",
    items: [
      { to: "/methods/factorization", label: "Factorization Method", icon: GitBranch },
      { to: "/methods/substitution", label: "Substitution Method", icon: Sigma },
      { to: "/methods/symmetrical", label: "Symmetry-Based Method", icon: Layers },
      { to: "/methods/numerical", label: "Numerical Method", icon: Activity },
    ],
  },
  {
    title: "Analysis",
    items: [{ to: "/graphs", label: "Graph Analysis", icon: LineChart }],
  },
  {
    title: "Workspace",
    items: [{ to: "/about", label: "About Project", icon: Info }],
  },
];

/**
 * Clean white fixed left sidebar inspired by EquationLab, powered by React Router NavLink.
 * Uses #2449C5 royal blue active pill, subtle hover states, and responsive collapse/drawer.
 */
export function SidebarNav({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navContent = (isMobile = false) => {
    const isRail = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-white text-[#172033]">
        {/* Brand header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-[#E5E7EB] ${
            isRail ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <NavLink to="/" onClick={onCloseMobile} className="min-w-0 flex-1 focus:outline-none">
            <BrandLogo collapsed={isRail} />
          </NavLink>
          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#EEF3FF] hover:text-[#2449C5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Grouped navigation */}
        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4 thin-scroll">
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.title} className="space-y-1">
              {!isRail && (
                <p className="mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    title={isRail ? item.label : undefined}
                    className={({ isActive }) =>
                      `group flex w-full items-center rounded-[10px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3565E8]/35 ${
                        isRail ? "justify-center px-2 py-2.5" : "gap-2.5 px-3 py-2"
                      } ${
                        isActive
                          ? "bg-gradient-to-r from-[#101B35] to-[#2449C5] text-white shadow-[0_3px_10px_rgba(36,73,197,0.24)]"
                          : "text-[#475569] hover:bg-[#EEF3FF] hover:text-[#101B35]"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-[17px] w-[17px] shrink-0 ${
                            isActive
                              ? "text-white"
                              : "text-[#3565E8] group-hover:text-[#2449C5]"
                          }`}
                          aria-hidden="true"
                        />
                        {!isRail && (
                          <span className="truncate text-[13px] font-medium leading-tight">
                            {item.label}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Minimal desktop collapse button */}
        {!isMobile && (
          <div className="flex justify-end border-t border-[#E5E7EB] p-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isRail ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isRail ? "Expand sidebar" : "Collapse sidebar"}
              className={`inline-flex h-9 items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] text-[#172033] transition-colors hover:border-[#C7D6F7] hover:bg-[#EEF3FF] hover:text-[#2449C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3565E8]/30 ${
                isRail ? "w-full" : "w-9"
              }`}
            >
              {isRail ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-[#E5E7EB] bg-white lg:sticky lg:top-0 lg:block lg:h-screen transition-[width] duration-200 ${
          collapsed ? "w-[72px]" : "w-[250px]"
        }`}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <div
            className="fixed inset-0 bg-[#101B35]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[268px] max-w-[85vw] border-r border-[#E5E7EB] bg-white shadow-xl">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
