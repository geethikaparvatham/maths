import { MiniPlotlyGraph } from "../MiniPlotlyGraph.jsx";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";

/**
 * Full-featured interactive monochromatic-blue Plotly graph panel used inside
 * each bespoke method section on the 4 Solving Methods page.
 * Shows the live backend curve, roots, turning points, graph interpretation,
 * and optional derivative summary in focused single-method mode.
 */
export function MethodGraphPanel({
  graphData,
  graphAnalysis,
  roots = [],
  reciprocalPairs = [],
  highlightReciprocalPairs = false,
  viewBounds = null,
  accent = "primary",
  title = "Interactive Graph · y = P(x)",
  showDerivatives = false,
  tall = false,
}) {
  const realCount = graphAnalysis?.distinct_real_root_count ?? roots.filter((r) => r.is_real).length;
  const complexCount = graphAnalysis?.complex_root_count ?? roots.filter((r) => !r.is_real).length;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-[#BAE6FD] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-4 py-2.5">
        <div className="min-w-0">
          <h4 className="text-xs font-semibold text-[#0C4A6E]">{title}</h4>
          <p className="text-[10.5px] text-slate-500">
            {graphData?.num_points || 0} live backend points · hover for coordinates
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge tone="primary">{realCount} Real</Badge>
          {complexCount > 0 && <Badge tone="blue">{complexCount} Complex</Badge>}
        </div>
      </div>

      <div className="p-3">
        <MiniPlotlyGraph
          graphData={graphData}
          roots={roots}
          reciprocalPairs={reciprocalPairs}
          highlightReciprocalPairs={highlightReciprocalPairs}
          viewBounds={viewBounds}
          accent={accent}
          heightClass={tall ? "h-[360px]" : "h-[275px]"}
        />

        {/* Compact legend */}
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 px-1 text-[10.5px] text-slate-500">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#0284C7]" />Exact root</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rotate-45 bg-[#0C4A6E]" />Repeated</span>
          <span className="inline-flex items-center gap-1"><span className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-[#0369A1]" />Local max</span>
          <span className="inline-flex items-center gap-1"><span className="h-0 w-0 border-x-[4px] border-t-[7px] border-x-transparent border-t-[#38BDF8]" />Local min</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full border-2 border-[#0EA5E9] bg-[#F0F9FF]" />Approx.</span>
        </div>
      </div>

      {/* Graph interpretation footer */}
      {graphAnalysis && (
        <div className="space-y-2.5 border-t border-slate-100 bg-[#F8FAFC]/80 px-4 py-3 text-[11px] text-slate-600">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                Y-Intercept
              </span>
              <span className="font-mono font-semibold text-[#0C4A6E]">
                (0, {graphAnalysis.y_intercept.exact_text})
              </span>
            </div>
            <div>
              <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                Curve Symmetry
              </span>
              <span className="font-medium text-[#0C4A6E]">
                {graphAnalysis.symmetry === "even"
                  ? "Even (y-axis)"
                  : graphAnalysis.symmetry === "odd"
                    ? "Odd (origin)"
                    : "Asymmetric"}
              </span>
            </div>
            <div>
              <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                End Behaviour
              </span>
              <span className="font-medium text-[#0C4A6E]">
                {graphAnalysis.end_behaviour.summary}
              </span>
            </div>
          </div>

          {graphAnalysis.turning_points?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                Extrema:
              </span>
              {graphAnalysis.turning_points.map((tp, idx) => (
                <span
                  key={idx}
                  className="rounded border border-[#BAE6FD] bg-white px-2 py-0.5 font-mono text-[10px] text-[#0C4A6E]"
                >
                  {tp.kind === "local_maximum" ? "Max" : tp.kind === "local_minimum" ? "Min" : "Inf"} ({tp.x.toFixed(2)}, {tp.y.toFixed(2)})
                </span>
              ))}
            </div>
          )}

          {showDerivatives && (
            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <div className="rounded-lg border border-[#BAE6FD] bg-white px-2.5 py-1.5">
                <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                  First Derivative P&prime;(x)
                </span>
                <div className="mt-0.5 overflow-x-auto text-[#0C4A6E]">
                  <MathFormula latex={graphAnalysis.first_derivative_latex} className="text-[11px]" />
                </div>
              </div>
              <div className="rounded-lg border border-[#BAE6FD] bg-white px-2.5 py-1.5">
                <span className="block text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
                  Second Derivative P&Prime;(x)
                </span>
                <div className="mt-0.5 overflow-x-auto text-[#0C4A6E]">
                  <MathFormula latex={graphAnalysis.second_derivative_latex} className="text-[11px]" />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
