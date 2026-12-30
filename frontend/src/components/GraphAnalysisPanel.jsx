import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { MathFormula } from "./MathFormula.jsx";
import { Badge } from "./ui/Badge.jsx";
import { Card } from "./ui/Card.jsx";

/**
 * Displays automatic calculus-based graph analysis computed by FastAPI/SymPy/NumPy:
 * derivatives P'(x) & P''(x), intercepts, turning points, extrema, inflection points,
 * increasing/decreasing intervals, positive/negative intervals, symmetry, and end behaviour.
 */
export function GraphAnalysisPanel({ analysis, compact = false }) {
  if (!analysis) {
    return (
      <Card
        title="Automatic Graph Analysis"
        subtitle="Derivatives, intercepts, turning points, intervals, symmetry, and end behaviour"
      >
        <p className="text-xs text-slate-500">
          Click <strong className="text-slate-700">SOLVE</strong> on any equation to compute derivative-based graph characteristics automatically.
        </p>
      </Card>
    );
  }

  return (
    <Card
      title="Automatic Graph Analysis"
      subtitle="Computed symbolically from P(x), P'(x), and P''(x)"
      action={
        <Badge tone={analysis.symmetry === "even" ? "primary" : analysis.symmetry === "odd" ? "blue" : "slate"}>
          {analysis.symmetry === "even"
            ? "Even Symmetry"
            : analysis.symmetry === "odd"
              ? "Odd Symmetry"
              : "No Even/Odd Symmetry"}
        </Badge>
      }
    >
      <div className="space-y-4">
        {/* Summary counters */}
        <dl className={`grid gap-2.5 ${compact ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-5"}`}>
          <StatTile label="Distinct Real Roots" value={String(analysis.distinct_real_root_count)} />
          <StatTile label="Complex Roots" value={String(analysis.complex_root_count)} />
          <StatTile label="Y-Intercept" value={`(0, ${analysis.y_intercept.exact_text})`} />
          <StatTile label="Turning Points" value={String(analysis.turning_points.length)} />
          {!compact && (
            <StatTile label="Inflection Pts" value={String(analysis.inflection_points.length)} />
          )}
        </dl>

        {/* First and second derivatives */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="equation-plate rounded-lg px-3.5 py-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              First Derivative
            </span>
            <div className="mt-1 overflow-x-auto text-slate-900">
              <MathFormula displayMode latex={analysis.first_derivative_latex} />
            </div>
          </div>
          <div className="equation-plate rounded-lg px-3.5 py-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Second Derivative
            </span>
            <div className="mt-1 overflow-x-auto text-slate-900">
              <MathFormula displayMode latex={analysis.second_derivative_latex} />
            </div>
          </div>
        </div>

        {/* Turning points / extrema */}
        <div>
          <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Turning Points &amp; Extrema
          </h4>
          {analysis.turning_points.length > 0 ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {analysis.turning_points.map((pt, idx) => (
                <div
                  key={`${pt.kind}-${idx}`}
                  className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                      {pt.kind === "local_maximum" ? (
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#0C4A6E]" aria-hidden="true" />
                      ) : pt.kind === "local_minimum" ? (
                        <ArrowDownRight className="h-3.5 w-3.5 text-[#0284C7]" aria-hidden="true" />
                      ) : null}
                      <span>{pt.label}</span>
                    </div>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-slate-700" title={`(${pt.x_text}, ${pt.y_text})`}>
                      ({pt.x.toFixed(3)}, {pt.y.toFixed(3)})
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-500">{pt.reason}</p>
                  </div>
                  <Badge
                    tone={
                      pt.kind === "local_maximum"
                        ? "navy"
                        : pt.kind === "local_minimum"
                          ? "primary"
                          : "blue"
                    }
                  >
                    {pt.is_exact ? "Exact" : "Approx"}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No real stationary turning points (monotone curve).</p>
          )}
        </div>

        {/* Inflection points */}
        {analysis.inflection_points.length > 0 && (
          <div>
            <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Concavity Inflection Points
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {analysis.inflection_points.map((pt, idx) => (
                <Badge key={idx} tone="blue">
                  ({pt.x.toFixed(3)}, {pt.y.toFixed(3)}) · {pt.concavity_change}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* X-intercepts */}
        <div>
          <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            X-Intercepts (Real Roots)
          </h4>
          {analysis.x_intercepts.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {analysis.x_intercepts.map((ix, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-md border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-1 text-[11px] text-[#0C4A6E]"
                >
                  <MathFormula latex={ix.latex} />
                  <span className="text-[10px] text-[#0284C7]">
                    · {ix.behavior}
                    {ix.multiplicity > 1 ? ` (×${ix.multiplicity})` : ""}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">None — P(x) does not intersect the x-axis.</p>
          )}
        </div>

        {/* Intervals grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <IntervalBox
            title="Increasing (P'(x) > 0)"
            icon={TrendingUp}
            tone="primary"
            items={analysis.increasing_intervals}
          />
          <IntervalBox
            title="Decreasing (P'(x) < 0)"
            icon={TrendingDown}
            tone="outline"
            items={analysis.decreasing_intervals}
          />
          <IntervalBox
            title="Positive (P(x) > 0)"
            tone="blue"
            items={analysis.positive_intervals}
          />
          <IntervalBox
            title="Negative (P(x) < 0)"
            tone="slate"
            items={analysis.negative_intervals}
          />
        </div>

        {/* Symmetry & End behaviour */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              Graph Symmetry
            </span>
            <p className="mt-0.5 font-medium text-slate-800">{analysis.symmetry_label}</p>
            <div className="mt-1 text-slate-700">
              <MathFormula latex={analysis.symmetry_latex} className="text-xs" />
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
              End Behaviour
            </span>
            <p className="mt-0.5 font-medium text-slate-800">
              {analysis.end_behaviour.summary}
            </p>
            <div className="mt-1 overflow-x-auto text-slate-700">
              <MathFormula latex={analysis.end_behaviour.latex} className="text-xs" />
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function StatTile({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-mono text-xs font-semibold tabular-nums text-slate-900" title={value}>
        {value}
      </dd>
    </div>
  );
}

function IntervalBox({ title, icon: Icon, tone, items }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-white px-3 py-2.5">
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />}
        <span>{title}</span>
      </div>
      {items?.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {items.map((interval, idx) => (
            <Badge key={idx} tone={tone}>
              <span className="font-mono">{interval.text}</span>
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-[11px] text-slate-400">None</span>
      )}
    </div>
  );
}
