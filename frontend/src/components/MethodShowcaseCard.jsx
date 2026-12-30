import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
} from "lucide-react";
import { MathFormula } from "./MathFormula.jsx";
import { MiniPlotlyGraph } from "./MiniPlotlyGraph.jsx";
import { Badge } from "./ui/Badge.jsx";
import { Button } from "./ui/Button.jsx";

const ACCENT_STYLES = {
  primary: { bar: "bg-[#2449C5]", plate: "border-l-[#2449C5]" },
  navy: { bar: "bg-[#101B35]", plate: "border-l-[#101B35]" },
  royal: { bar: "bg-[#3565E8]", plate: "border-l-[#3565E8]" },
  sky: { bar: "bg-[#3B82F6]", plate: "border-l-[#3B82F6]" },
};

/**
 * Independent monochromatic-blue card for one of the four separate solving methods.
 * Highlights the distinct mathematical artifact for each method:
 * - Factorization: individual factors
 * - Substitution: reduced R(y) equation with y = x + 1/x
 * - Symmetry-Based: reciprocal root pairs & graph bracket highlight
 * - Numerical: max residual & numerical verification accuracy
 */
export function MethodShowcaseCard({
  config,
  data,
  isLoading,
  error,
  onTryInSolver,
  onOpenMethod,
  expandedLayout = false,
}) {
  const [showSteps, setShowSteps] = useState(expandedLayout);
  const style = ACCENT_STYLES[config.accent] || ACCENT_STYLES.primary;

  useEffect(() => {
    if (expandedLayout) setShowSteps(true);
  }, [expandedLayout]);

  const solve = data?.solve;
  const graph = data?.graph;
  const methodDetail = solve?.all_methods?.[config.id];
  const ga = solve?.graph_analysis;
  const allRoots = solve?.roots || [];
  const realRoots = allRoots.filter((r) => r.is_real);
  const complexCount = ga?.complex_root_count ?? 0;

  const reciprocalPairs =
    methodDetail?.reciprocal_pairs?.length > 0
      ? methodDetail.reciprocal_pairs
      : solve?.reciprocal_pairs || [];

  const maxResidual =
    typeof methodDetail?.intermediate_results?.max_residual === "number"
      ? methodDetail.intermediate_results.max_residual
      : solve?.verification?.items?.length
        ? Math.max(...solve.verification.items.map((item) => item.residual_abs || 0))
        : null;

  return (
    <article
      role={onOpenMethod ? "button" : undefined}
      tabIndex={onOpenMethod ? 0 : undefined}
      onClick={onOpenMethod ? () => onOpenMethod(config.id) : undefined}
      onKeyDown={
        onOpenMethod
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenMethod(config.id);
              }
            }
          : undefined
      }
      aria-label={onOpenMethod ? `Open ${config.name} workspace` : undefined}
      className={`flex flex-col overflow-hidden rounded-2xl border border-[#D6E0FA] bg-white shadow-[0_2px_10px_rgba(23,59,112,0.035)] transition-all hover:border-[#93C5FD] hover:shadow-[0_6px_22px_rgba(23,59,112,0.08)] ${onOpenMethod ? "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2449C5]/40" : ""}`}
    >
      <div className={`h-1 w-full ${style.bar}`} />

      <div className="flex flex-1 flex-col p-5">
        {/* 1. Method number, name & verification status */}
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">{config.badge}</Badge>
              {solve?.verification && (
                <Badge tone={solve.verification.all_verified ? "primary" : "outline"}>
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {solve.verification.verified_count}/{solve.verification.total_roots_checked} Verified
                </Badge>
              )}
            </div>
            <h3 className="mt-2 text-base font-semibold tracking-tight text-[#101B35]">
              {config.name}
            </h3>
          </div>

          <Button
            variant="subtle"
            size="sm"
            iconRight={ArrowUpRight}
            onClick={(e) => {
              e.stopPropagation();
              onTryInSolver(config.equation, config.id);
            }}
          >
            Open in Solver
          </Button>
        </div>

        {/* 2. Short description */}
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          {config.howItWorks}
        </p>

        {/* 3. Example equation */}
        <div className={`equation-plate mt-3 rounded-lg border-l-[3px] px-3.5 py-2.5 ${style.plate}`}>
          <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#101B35]/70">
            <span>Example Equation</span>
            {solve && (
              <span className="capitalize text-[#2449C5]">
                {solve.analysis.symmetry.classification.replace("_", "-")} · deg {solve.analysis.degree}
              </span>
            )}
          </div>
          <div className="mt-1 overflow-x-auto text-[#101B35]">
            {solve ? (
              <MathFormula latex={solve.analysis.latex} className="text-sm" />
            ) : (
              <span className="font-mono text-xs font-semibold">{config.equation}</span>
            )}
          </div>
        </div>

        {/* Content body: loading / error / real backend graph & method-specific output */}
        {isLoading ? (
          <div className="mt-4 flex h-[250px] flex-col items-center justify-center gap-2 rounded-xl border border-[#D6E0FA] bg-[#F8FAFC] text-xs text-slate-500">
            <LoaderCircle className="h-5 w-5 animate-spin text-[#2449C5]" aria-hidden="true" />
            <span>Computing live solution &amp; graph from backend…</span>
          </div>
        ) : error ? (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#101B35]/30 bg-[#EEF3FF] p-3.5 text-xs text-[#101B35]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#101B35]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#101B35]">Backend calculation unavailable</p>
              <p className="mt-0.5 text-slate-700">{error}</p>
            </div>
          </div>
        ) : solve && graph ? (
          <div className={`mt-4 grid gap-4 ${expandedLayout ? "lg:grid-cols-12" : "grid-cols-1"}`}>
            {/* 6 & 7. Separate interactive Plotly graph with controls */}
            <div
              className={expandedLayout ? "lg:col-span-6" : ""}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <MiniPlotlyGraph
                graphData={graph}
                roots={allRoots}
                reciprocalPairs={reciprocalPairs}
                highlightReciprocalPairs={config.id === "symmetrical"}
                viewBounds={config.viewBounds}
                accent={config.accent}
                heightClass={expandedLayout ? "h-[285px]" : "h-[240px]"}
              />
            </div>

            <div className={`flex flex-col justify-between gap-3 ${expandedLayout ? "lg:col-span-6" : ""}`}>
              <div className="space-y-2.5">
                {/* Method-specific highlight artifact */}
                {config.id === "factorization" && methodDetail?.factors?.length > 0 && (
                  <div className="rounded-xl border border-[#C7D6F7] bg-[#EEF3FF]/65 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#101B35]">
                      Individual Factors
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {methodDetail.factors.map((f, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-md border border-[#C7D6F7] bg-white px-2.5 py-1 text-xs text-[#101B35]"
                        >
                          <MathFormula latex={f.factor_latex} className="text-[11.5px]" />
                          {f.multiplicity > 1 && (
                            <span className="font-mono text-[10px] text-[#2449C5]">^{f.multiplicity}</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {config.id === "substitution" && methodDetail?.reduced_equation_latex && (
                  <div className="rounded-xl border border-[#C7D6F7] bg-[#EEF3FF]/65 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#101B35]">
                      Reduced Equation (y = x + 1/x)
                    </span>
                    <div className="mt-1 overflow-x-auto text-[#101B35]">
                      <MathFormula
                        latex={
                          methodDetail.reduced_equation_latex.includes("=")
                            ? methodDetail.reduced_equation_latex
                            : `${methodDetail.reduced_equation_latex} = 0`
                        }
                        className="text-xs"
                      />
                    </div>
                  </div>
                )}

                {config.id === "symmetrical" && reciprocalPairs.length > 0 && (
                  <div className="rounded-xl border border-[#C7D6F7] bg-[#EEF3FF]/65 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#101B35]">
                      Reciprocal Root Pairs (r · 1/r = 1)
                    </span>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {reciprocalPairs.map((pair, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[#C7D6F7] bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-[#101B35]"
                        >
                          {pair.root_2 ? `${pair.root_1} ↔ ${pair.root_2}` : pair.root_1}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {config.id === "numerical" && maxResidual !== null && (
                  <div className="rounded-xl border border-[#C7D6F7] bg-[#EEF3FF]/65 p-3">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#101B35]">
                      Numerical Accuracy &amp; Residual Check
                    </span>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#101B35] tabular-nums">
                      <span>
                        Max residual:{" "}
                        <strong className="font-mono text-[#101B35]">
                          |P(r)| ≤ {maxResidual.toExponential(2)}
                        </strong>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#2449C5]">
                        Companion + nroots + brentq
                      </span>
                    </div>
                  </div>
                )}

                {/* 5. Computed roots */}
                <div className="rounded-xl border border-slate-200/85 bg-[#F8FAFC] p-3">
                  <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    <span>Computed Roots</span>
                    <span className="text-[#101B35]">
                      {realRoots.length} real · {complexCount} complex
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {allRoots.map((root, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] tabular-nums ${
                          root.is_real
                            ? "border-[#C7D6F7] bg-white text-[#101B35]"
                            : "border-[#D6E0FA] bg-[#EEF3FF] text-[#101B35]"
                        }`}
                      >
                        <span className="font-mono text-[10.5px]">
                          {root.is_real
                            ? root.exact_text && root.exact_text.length <= 12
                              ? root.exact_text
                              : root.approx_real.toFixed(4)
                            : root.approx_text}
                        </span>
                        {root.multiplicity > 1 && (
                          <span className="font-mono text-[10px] font-semibold text-[#2449C5]">
                            ×{root.multiplicity}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Compact graph interpretation */}
                {ga && (
                  <div className="rounded-xl border border-slate-200/80 bg-white p-3 text-[11.5px] leading-relaxed text-slate-600">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Graph Summary
                    </span>
                    <ul className="mt-1 space-y-1">
                      <li>
                        • <strong className="text-[#101B35]">Symmetry:</strong>{" "}
                        {ga.symmetry === "even"
                          ? "Even (symmetric about y-axis)"
                          : ga.symmetry === "odd"
                            ? "Odd (origin symmetric)"
                            : "No even/odd symmetry"}
                      </li>
                      <li>
                        • <strong className="text-[#101B35]">Extrema:</strong>{" "}
                        {ga.turning_points.length > 0
                          ? ga.turning_points
                              .map((tp) => `${tp.label} (${tp.x.toFixed(2)}, ${tp.y.toFixed(2)})`)
                              .join(" · ")
                          : "None"}
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              {/* 4. Step-by-step live derivation */}
              {methodDetail?.steps?.length > 0 && (
                <div className="rounded-xl border border-[#D6E0FA] bg-[#F8FAFC]">
                  <button
                    type="button"
                    aria-expanded={showSteps}
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowSteps((v) => !v);
                    }}
                    className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-[#101B35] transition-colors hover:bg-[#EEF3FF]"
                  >
                    <span>Step-by-Step Solution ({methodDetail.steps.length} steps)</span>
                    {showSteps ? (
                      <ChevronUp className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />
                    )}
                  </button>

                  {showSteps && (
                    <ol className="space-y-2 border-t border-[#D6E0FA] p-3">
                      {methodDetail.steps.map((step) => (
                        <li key={step.step_number} className="rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-[11px]">
                          <div className="flex items-start gap-2">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#101B35] font-mono text-[9.5px] font-semibold text-white">
                              {step.step_number}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold text-[#101B35]">{step.title}</p>
                              <p className="mt-0.5 text-slate-600">{step.explanation}</p>
                              {step.latex && (
                                <div className="mt-1.5 overflow-x-auto rounded border border-[#D6E0FA] bg-[#EEF3FF]/60 px-2 py-1 text-[#101B35]">
                                  <MathFormula latex={step.latex} className="text-[11px]" />
                                </div>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {solve && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <span className="text-slate-500">Best for: {config.bestFor}</span>
            {onOpenMethod && (
              <span className="font-semibold text-[#2449C5]">
                Open full workspace →
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
