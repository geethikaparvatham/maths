import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { MethodGraphPanel } from "./MethodGraphPanel.jsx";
import { MethodStepList } from "./MethodStepList.jsx";
import { MethodVerificationTable } from "./MethodVerificationTable.jsx";

/**
 * Method 04 — Numerical Method.
 * Visual layout: Precision Telemetry Strip (Solver engine, Max Residual, Root Split)
 * paired with ALTERNATING body layout: Graph on the left, Residual Table + Steps on the right.
 */
export function NumericalMethodSection({
  config,
  data,
  onTryInSolver,
  focused = false,
}) {
  const { solve, graph } = data;
  const methodDetail = solve.all_methods.numerical;
  const inter = methodDetail?.intermediate_results || {};
  const realRoot = solve.roots.find((r) => r.is_real);
  const maxResidual =
    typeof inter.max_residual === "number" ? inter.max_residual : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-[#BAE6FD] bg-white shadow-[0_2px_12px_rgba(23,59,112,0.04)]">
      <div className="h-1.5 w-full bg-[#0EA5E9]" />

      {/* Header + Precision Telemetry Strip */}
      <div className="border-b border-slate-100 bg-[#F0F9FF]/45 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">Method 04</Badge>
              <Badge tone="blue">Precision Numerical Solver</Badge>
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

        {/* Equation + Telemetry Metrics Row */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2.5">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-500">
              Polynomial Equation
            </span>
            <div className="mt-1 text-[#0C4A6E]">
              <MathFormula latex={solve.analysis.latex} className="text-sm font-semibold" />
            </div>
          </div>

          <div className="rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2.5">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#0284C7]">
              Primary Real Root
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-[#0C4A6E] tabular-nums">
              {realRoot ? `x ≈ ${realRoot.approx_real.toFixed(6)}` : "None"}
            </p>
          </div>

          <div className="rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2.5">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#0284C7]">
              Max Residual |P(r)|
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-[#0C4A6E] tabular-nums">
              {maxResidual !== null ? maxResidual.toExponential(2) : "—"}
            </p>
          </div>

          <div className="rounded-xl border border-[#BAE6FD] bg-[#0C4A6E] px-3.5 py-2.5 text-white">
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-[#7DD3FC]">
              Numerical Engine
            </span>
            <p className="mt-1 truncate text-xs font-semibold text-white" title={inter.engine || ""}>
              nroots + SciPy brentq
            </p>
          </div>
        </div>
      </div>

      {/* Alternating body: Left = Graph, Right = Full Residual Table + Steps */}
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
          <MethodVerificationTable
            roots={solve.roots}
            verification={solve.verification}
            showSubstitution
          />
          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-[#0C4A6E]">
              Algorithmic Procedure ({methodDetail.steps.length} steps)
            </h4>
            <MethodStepList steps={methodDetail.steps} />
          </div>
        </div>
      </div>
    </section>
  );
}
