import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { MethodGraphPanel } from "./MethodGraphPanel.jsx";
import { MethodStepList } from "./MethodStepList.jsx";
import { MethodVerificationTable } from "./MethodVerificationTable.jsx";

/**
 * Method 02 — Substitution Method.
 * Visual layout: Horizontal 3-Stage Transformation Pipeline (P(x) -> y = x + 1/x -> R(y) -> y-roots)
 * with ALTERNATING body layout: Graph on the left, Derivation + Back-Substitution on the right.
 */
export function SubstitutionMethodSection({
  config,
  data,
  onTryInSolver,
  focused = false,
}) {
  const { solve, graph } = data;
  const methodDetail = solve.all_methods.substitution;
  const yRoots = methodDetail?.y_roots || [];
  const reducedLatex = methodDetail?.reduced_equation_latex || "";
  const reducedDisplay = reducedLatex.includes("=")
    ? reducedLatex
    : `${reducedLatex} = 0`;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#C7D6F7] bg-white shadow-[0_2px_12px_rgba(23,59,112,0.04)]">
      <div className="h-1.5 w-full bg-[#101B35]" />

      {/* Header + 3-Stage Transformation Pipeline */}
      <div className="border-b border-slate-100 bg-[#EEF3FF]/45 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Method 02</Badge>
              <Badge tone="blue">Degree-Reduction Pipeline</Badge>
              <Badge tone="slate">
                {solve.analysis.symmetry.label} · Degree {solve.analysis.degree}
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

        {/* Horizontal 3-Stage Transformation Flow */}
        <div className="mt-4 grid grid-cols-1 items-center gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
          <div className="rounded-xl border border-[#D6E0FA] bg-white px-4 py-3">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
              Stage 1 · Original Reciprocal
            </span>
            <div className="mt-1.5 overflow-x-auto text-[#101B35]">
              <MathFormula latex={solve.analysis.latex} className="text-xs font-semibold" />
            </div>
          </div>

          <div className="hidden justify-center md:flex">
            <ArrowRight className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />
          </div>

          <div className="rounded-xl border border-[#93C5FD] bg-[#101B35] px-4 py-3 text-white">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#93C5FD]">
              Stage 2 · Substitution Map
            </span>
            <div className="mt-1.5">
              <MathFormula latex="y = x + \frac{1}{x}" className="text-sm font-semibold" />
            </div>
            <p className="mt-1 font-mono text-[10px] text-[#D6E0FA]">
              x² + 1/x² = y² − 2
            </p>
          </div>

          <div className="hidden justify-center md:flex">
            <ArrowRight className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />
          </div>

          <div className="rounded-xl border border-[#C7D6F7] bg-white px-4 py-3">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#2449C5]">
              Stage 3 · Reduced Quadratic
            </span>
            <div className="mt-1.5 overflow-x-auto text-[#101B35]">
              {reducedLatex ? (
                <MathFormula latex={reducedDisplay} className="text-xs font-semibold" />
              ) : (
                <span className="text-xs text-[#64748B]">Not applicable</span>
              )}
            </div>
          </div>
        </div>

        {/* Computed Intermediate y-Roots */}
        {yRoots.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-[#D6E0FA] bg-white px-3.5 py-2 text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#101B35]">
              Intermediate y-roots:
            </span>
            {yRoots.map((yr, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#C7D6F7] bg-[#EEF3FF] px-2.5 py-0.5 text-[#101B35]"
              >
                <span className="text-[10px] font-semibold text-[#2449C5]">y{idx + 1} =</span>
                {yr.exact_latex ? (
                  <MathFormula latex={yr.exact_latex} className="text-[11px]" />
                ) : (
                  <span className="font-mono text-[11px]">{yr.approx_text}</span>
                )}
                <span className="font-mono text-[10px] text-slate-500">
                  (≈ {yr.approx_real.toFixed(3)})
                </span>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Alternating body: Left = Graph, Right = Steps + Verification */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12">
        <div className="order-2 lg:order-1 lg:col-span-6">
          <MethodGraphPanel
            graphData={graph}
            graphAnalysis={solve.graph_analysis}
            roots={solve.roots}
            viewBounds={config.viewBounds}
            accent={config.accent}
            title={`Graph · ${solve.analysis.normalized_equation}`}
            showDerivatives={focused}
            tall={focused}
          />
        </div>

        <div className="order-1 space-y-4 lg:order-2 lg:col-span-6">
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[#101B35]">
              Reduction &amp; Back-Substitution ({methodDetail.steps.length} steps)
            </h4>
            <MethodStepList steps={methodDetail.steps} />
          </div>
          <MethodVerificationTable
            roots={solve.roots}
            verification={solve.verification}
            showSubstitution={focused}
          />
        </div>
      </div>
    </section>
  );
}
