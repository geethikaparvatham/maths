import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";

/**
 * Displays real backend equation analysis (degree, structure, coefficients,
 * missing terms, parity, reciprocal identity check) inside a focused method workspace.
 */
export function MethodEquationAnalysis({ analysis }) {
  if (!analysis) return null;

  const missingDisplay = analysis.missing_powers?.length
    ? analysis.missing_powers
        .map((p) => (p === 0 ? "const" : p === 1 ? "x" : `x^${p}`))
        .join(", ")
    : "None";

  return (
    <div className="rounded-2xl border border-[#BAE6FD] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#0C4A6E]">
            Equation Analysis
          </h4>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {analysis.symmetry.explanation}
          </p>
        </div>
        <Badge tone={analysis.symmetry.is_reciprocal ? "navy" : analysis.symmetry.is_anti_reciprocal ? "blue" : "slate"}>
          {analysis.symmetry.label}
        </Badge>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        <InfoCell label="Degree" value={String(analysis.degree)} />
        <InfoCell label="Structure" value={analysis.polynomial_structure} />
        <InfoCell label="Leading Coeff." value={analysis.leading_coefficient} />
        <InfoCell label="Constant Term" value={analysis.constant_term} />
        <InfoCell label="Missing Terms" value={missingDisplay} />
        <InfoCell label="Parity" value={analysis.symmetry.parity} />
      </dl>

      <div className="mt-3 overflow-x-auto rounded-lg border border-[#BAE6FD] bg-[#F0F9FF]/60 px-3.5 py-2 text-[#0C4A6E]">
        <MathFormula displayMode latex={analysis.symmetry.identity_check_latex} className="text-xs" />
      </div>
    </div>
  );
}

function InfoCell({ label, value }) {
  return (
    <div className="rounded-lg border border-[#BAE6FD] bg-[#F8FAFC] px-3 py-2">
      <dt className="text-[9.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/70">
        {label}
      </dt>
      <dd className="mt-0.5 truncate font-mono text-xs font-semibold capitalize text-[#0C4A6E]" title={value}>
        {value}
      </dd>
    </div>
  );
}
