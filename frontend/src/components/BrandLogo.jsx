import { Calculator } from "lucide-react";

/**
 * Brand emblem and title for the white sidebar header (expanded or collapsed).
 */
export function BrandLogo({ collapsed = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 text-left transition-opacity hover:opacity-90 focus:outline-none ${
        collapsed ? "justify-center" : "w-full"
      }`}
      title="Smart Equation Solver & Graph Analyzer"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#101B35] to-[#2449C5] text-white shadow-[0_2px_8px_rgba(41,77,196,0.24)]">
        <Calculator className="h-[18px] w-[18px]" aria-hidden="true" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="truncate text-[14px] font-bold leading-tight tracking-tight text-[#172033]">
            Smart Solver
          </div>
          <div className="truncate text-[11px] font-medium text-[#64748B]">
            Equation &amp; Graph Analyzer
          </div>
        </div>
      )}
    </button>
  );
}
