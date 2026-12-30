import { ArrowDown, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { MethodGraphPanel } from "./MethodGraphPanel.jsx";
import { MethodStepList } from "./MethodStepList.jsx";
import { MethodVerificationTable } from "./MethodVerificationTable.jsx";

/**
 * Method 01 — Factorization Method.
 * Visual layout: Factor Decomposition Flow (equation -> individual factor tiles -> root arrows)
 * paired with Derivation/Verification on the left and the interactive graph on the right.
 */
export function FactorizationMethodSection({
  config,
  data,
  onTryInSolver,
  focused = false,
}) {
  const { solve, graph } = data;
  const methodDetail = solve.all_methods.factorization;
  const factors = methodDetail?.factors || [];

  return (
    <section className="overflow-hidden rounded-2xl border border-[#BAE6FD] bg-white shadow-[0_2px_12px_rgba(23,59,112,0.04)]">
      <div className="h-1.5 w-full bg-[#0284C7]" />

      {/* Header + Equation Banner */}
      <div className="border-b border-slate-100 bg-[#F8FAFC]/80 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="solidBlue">Method 01</Badge>
              <Badge tone="primary">Factor Decomposition</Badge>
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
            <h3 className="mt-2 text-lg font-bold tracking-tight text-[#0C4A6E]">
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

        {/* Visual Factor Decomposition Strip */}
        {factors.length > 0 && (
          <div className="mt-4 rounded-xl border border-[#BAE6FD] bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0C4A6E]/75">
                Original Polynomial → Rational Factors → Zero-Product Roots
              </span>
              <MathFormula latex={solve.analysis.latex} className="text-sm font-semibold text-[#0C4A6E]" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {factors.map((factor, idx) => (
                <div
                  key={idx}
                  className="flex flex-col items-center rounded-xl border border-[#BAE6FD] bg-[#F0F9FF]/65 px-3 py-2.5 text-center"
                >
                  <span className="text-[9.5px] font-semibold uppercase tracking-wide text-[#0284C7]">
                    Factor {idx + 1}
                  </span>
                  <div className="mt-1 text-[#0C4A6E]">
                    <MathFormula latex={`${factor.factor_latex} = 0`} className="text-xs font-semibold" />
                  </div>
                  <ArrowDown className="my-1 h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0C4A6E] ring-1 ring-inset ring-[#BAE6FD]">
                    {factor.roots_text.length > 0 ? `x = ${factor.roots_text.join(", ")}` : `deg ${factor.degree}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main content: Left = Steps + Verification, Right = Graph */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[#0C4A6E]">
              Step-by-Step Derivation ({methodDetail.steps.length} steps)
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
