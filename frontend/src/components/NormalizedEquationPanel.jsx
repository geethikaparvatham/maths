import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Code2, Info } from "lucide-react";
import { MathFormula } from "./MathFormula.jsx";
import { Badge } from "./ui/Badge.jsx";

function formatPowerLabel(power) {
  if (power === 0) return "const";
  if (power === 1) return "x";
  return `x^${power}`;
}

/**
 * Displays the normalized standard polynomial output, exact BigInt-rational
 * coefficient breakdown, missing terms, normalization notes, and the exact
 * JSON payload prepared for future backend API integration.
 */
export function NormalizedEquationPanel({ normalized, apiStatus }) {
  const [showPayload, setShowPayload] = useState(false);

  if (!normalized) return null;

  const missingDisplay =
    normalized.missingPowers.length > 0
      ? normalized.missingPowers.map(formatPowerLabel).join(", ")
      : "None";

  return (
    <section
      aria-label="Normalized polynomial summary"
      className="animate-panel-in rounded-2xl border border-[#D6E0FA] bg-white p-4 shadow-[0_2px_10px_rgba(23,59,112,0.035)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Badge tone="primary">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Syntax Valid &amp; Normalized
          </Badge>
          {normalized.wasNormalized && (
            <Badge tone="blue">Standard Form Applied</Badge>
          )}
          <span className="overflow-x-auto text-sm font-medium text-[#101B35]">
            <MathFormula latex={normalized.latex} />
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowPayload((prev) => !prev)}
          aria-expanded={showPayload}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#101B35] transition-colors hover:border-[#C7D6F7] hover:bg-[#EEF3FF]"
        >
          <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Backend Payload</span>
          {showPayload ? (
            <ChevronUp className="h-3 w-3" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3 w-3" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Compact structural metadata from the safe frontend parser */}
      <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Degree
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
            {normalized.degree}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Non-Zero Terms
          </dt>
          <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
            {normalized.termCount}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Missing Terms
          </dt>
          <dd className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-900" title={missingDisplay}>
            {missingDisplay}
          </dd>
        </div>

        <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2">
          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Coefficients
          </dt>
          <dd className="mt-0.5 capitalize text-xs font-semibold text-slate-900">
            {normalized.coefficientKinds.join(", ")}
          </dd>
        </div>
      </dl>

      {/* Descending exact coefficient vector */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="mr-1 font-medium text-slate-500">
          Standard vector (x^{normalized.degree} → const):
        </span>
        {normalized.denseCoefficients.map((coeff, idx) => {
          const power = normalized.degree - idx;
          const isMissing = coeff === "0";
          return (
            <span
              key={power}
              className={`rounded border px-2 py-0.5 font-mono ${
                isMissing
                  ? "border-slate-200 bg-slate-50 text-slate-400"
                  : "border-[#C7D6F7] bg-[#EEF3FF] text-[#101B35]"
              }`}
              title={`Coefficient of ${formatPowerLabel(power)}`}
            >
              {coeff}
            </span>
          );
        })}
      </div>

      {/* Normalization notes */}
      {normalized.warnings.length > 0 && (
        <ul className="mt-3 space-y-1">
          {normalized.warnings.map((msg) => (
            <li
              key={msg}
              className="flex items-start gap-1.5 text-[11px] text-slate-600"
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2449C5]" aria-hidden="true" />
              <span>{msg}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Backend payload preview ready for API integration */}
      {showPayload && (
        <div className="mt-3 rounded-lg border border-[#1E3A6E] bg-[#101B35] p-3 text-blue-50">
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-[#93C5FD]">
            <span>Normalized JSON payload sent to FastAPI</span>
            <span>
              {apiStatus === "online"
                ? "Connected (/api/equations/*)"
                : "API offline"}
            </span>
          </div>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#C7D6F7]">
            {JSON.stringify(normalized.backendPayload, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
