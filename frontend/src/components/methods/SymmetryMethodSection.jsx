import { ArrowLeftRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { MethodGraphPanel } from "./MethodGraphPanel.jsx";
import { MethodStepList } from "./MethodStepList.jsx";
import { MethodVerificationTable } from "./MethodVerificationTable.jsx";

/**
 * Method 03 — Symmetry-Based Method.
 * Visual layout: Coefficient Palindrome Mirror Matrix + Reciprocal Root-Pair Cards
 * paired with Derivation/Verification on the left and the graph WITH dotted blue
 * reciprocal-pair brackets on the right.
 */
export function SymmetryMethodSection({
  config,
  data,
  onTryInSolver,
  focused = false,
}) {
  const { solve, graph } = data;
  const methodDetail = solve.all_methods.symmetrical;
  const coeffs = solve.analysis.dense_coefficients || [];
  const deg = solve.analysis.degree;
  const pairs =
    methodDetail?.reciprocal_pairs?.length > 0
      ? methodDetail.reciprocal_pairs
      : solve.reciprocal_pairs || [];

  return (
    <section className="overflow-hidden rounded-2xl border border-[#C7D6F7] bg-white shadow-[0_2px_12px_rgba(23,59,112,0.04)]">
      <div className="h-1.5 w-full bg-[#3565E8]" />

      {/* Header + Palindrome Coefficient Matrix + Root Pair Strip */}
      <div className="border-b border-slate-100 bg-[#F8FAFC]/80 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Method 03</Badge>
              <Badge tone="primary">Reciprocal Symmetry</Badge>
              <Badge tone="slate">
                {solve.analysis.symmetry.label} · Degree {deg}
              </Badge>
              {solve.verification?.all_verified && (
                <Badge tone="primary">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {solve.verification.verified_count}/{solve.verification.total_roots_checked} Verified
                </Badge>
              )}
            </div>
            <h3 className="mt-2 text-lg font-bold tracking-tight text-[#101B35]">
              {config.name}
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">
              {config.howItWorks}
            </p>
          </div>

          <Button
            variant="subtle"
            size="sm"
            iconRight={ArrowUpRight}
            onClick={() => onTryInSolver(config.equation, config.id)}
          >
            Open in Solver
          </Button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Coefficient Symmetry Palindrome Matrix */}
          <div className="rounded-xl border border-[#D6E0FA] bg-white p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#101B35]/75">
                Coefficient Palindrome Mirror (aₖ = aₙ₋ₖ)
              </span>
              <MathFormula latex={solve.analysis.latex} className="text-xs font-semibold text-[#101B35]" />
            </div>

            <div className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(64px,1fr))] gap-2">
              {coeffs.map((val, idx) => {
                const power = deg - idx;
                const distFromEdge = Math.min(idx, coeffs.length - 1 - idx);
                const isCenter = idx === coeffs.length - 1 - idx;
                const boxTone = isCenter
                  ? "border-[#101B35] bg-[#101B35] text-white"
                  : distFromEdge === 0
                    ? "border-[#2449C5] bg-[#EEF3FF] text-[#101B35]"
                    : "border-[#93C5FD] bg-white text-[#101B35]";
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border px-2 py-2 text-center tabular-nums ${boxTone}`}
                  >
                    <span className={`block text-[9.5px] font-medium ${isCenter ? "text-[#93C5FD]" : "text-slate-500"}`}>
                      a<sub>{power}</sub>
                    </span>
                    <span className="mt-0.5 block font-mono text-sm font-bold">{val}</span>
                    <span className={`block text-[9px] ${isCenter ? "text-[#D6E0FA]" : "text-[#2449C5]"}`}>
                      {isCenter ? "Center" : `Pair ${distFromEdge + 1}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reciprocal Root Pairs Panel */}
          <div className="rounded-xl border border-[#C7D6F7] bg-[#EEF3FF]/65 p-4 lg:col-span-5">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#101B35]">
              Reciprocal Root Pairs (r · 1/r = 1)
            </span>
            <div className="mt-2.5 space-y-2">
              {pairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D6E0FA] bg-white px-3 py-2 text-xs"
                >
                  <div className="inline-flex items-center gap-2 font-mono font-semibold text-[#101B35]">
                    <span>{pair.root_1}</span>
                    <ArrowLeftRight className="h-3.5 w-3.5 text-[#2449C5]" aria-hidden="true" />
                    <span>{pair.root_2}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[10.5px] text-slate-600">
                    {pair.product_approx && (
                      <span className="rounded bg-[#EEF3FF] px-1.5 py-0.5 text-[#101B35]">
                        prod = {pair.product_approx}
                      </span>
                    )}
                    {pair.sum_y && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                        y = {pair.sum_y}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Body: Left = Steps + Verification, Right = Graph with dotted blue reciprocal pair arcs */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[#101B35]">
              Symmetry Derivation ({methodDetail.steps.length} steps)
            </h4>
            <MethodStepList steps={methodDetail.steps} />
          </div>
          <MethodVerificationTable
            roots={solve.roots}
            verification={solve.verification}
            showSubstitution={focused}
          />
        </div>

        <div className="lg:col-span-6">
          <MethodGraphPanel
            graphData={graph}
            graphAnalysis={solve.graph_analysis}
            roots={solve.roots}
            reciprocalPairs={pairs}
            highlightReciprocalPairs
            viewBounds={config.viewBounds}
            accent={config.accent}
            title={`Graph · ${solve.analysis.normalized_equation}`}
            showDerivatives={focused}
            tall={focused}
          />
        </div>
      </div>
    </section>
  );
}
