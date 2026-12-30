import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { MethodShowcaseCard } from "./MethodShowcaseCard.jsx";
import { Tabs } from "./ui/Tabs.jsx";
import { Button } from "./ui/Button.jsx";
import { FOUR_METHOD_CONFIGS } from "../data/mathContent.js";

const FILTER_TABS = [
  { id: "all", label: "All 4 Methods" },
  ...FOUR_METHOD_CONFIGS.map((cfg) => ({ id: cfg.id, label: cfg.shortName })),
];

/**
 * Displays all four separate solving methods, each with its own equation example,
 * live backend-computed step-by-step solution, roots, graph interpretation,
 * and individual interactive Plotly.js graph.
 */
export function FourMethodsSection({
  showcaseData,
  isLoading,
  errors,
  onRetry,
  onTryInSolver,
  onOpenMethod,
  compactHeader = false,
}) {
  const [selectedFilter, setSelectedFilter] = useState("all");

  const visibleConfigs =
    selectedFilter === "all"
      ? FOUR_METHOD_CONFIGS
      : FOUR_METHOD_CONFIGS.filter((cfg) => cfg.id === selectedFilter);

  const isSingleFocus = visibleConfigs.length === 1;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className={`${compactHeader ? "text-base" : "text-lg"} font-semibold tracking-tight text-[#101B35]`}>
            Four Separate Solving Methods &amp; Graphs
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Each method solves its own distinct equation live via FastAPI with its own interactive blue Plotly graph.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Tabs
            tabs={FILTER_TABS}
            activeTab={selectedFilter}
            onChange={setSelectedFilter}
            variant="pills"
            ariaLabel="Filter solving method"
          />
          {Object.keys(errors || {}).length > 0 && (
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      </div>

      {/* Shared monochromatic-blue marker legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2449C5]" />Exact root</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rotate-45 bg-[#101B35]" />Repeated root</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0 w-0 border-x-[4px] border-b-[8px] border-x-transparent border-b-[#1E40AF]" />Local max</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-0 w-0 border-x-[4px] border-t-[8px] border-x-transparent border-t-[#60A5FA]" />Local min</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-[#3B82F6] bg-[#EEF3FF]" />Numerical approx.</span>
      </div>

      <div className={`grid gap-5 ${isSingleFocus ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-2"}`}>
        {visibleConfigs.map((cfg) => (
          <MethodShowcaseCard
            key={cfg.id}
            config={cfg}
            data={showcaseData[cfg.id]}
            isLoading={isLoading}
            error={errors[cfg.id]}
            onTryInSolver={onTryInSolver}
            onOpenMethod={onOpenMethod}
            expandedLayout={isSingleFocus}
          />
        ))}
      </div>
    </section>
  );
}
