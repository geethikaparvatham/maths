import { MathFormula } from "../MathFormula.jsx";

/**
 * Clean vertical step-by-step derivation list styled in monochromatic blue.
 */
export function MethodStepList({ steps = [], maxPreview = null }) {
  const visible =
    typeof maxPreview === "number" ? steps.slice(0, maxPreview) : steps;

  return (
    <ol className="space-y-2.5">
      {visible.map((step) => (
        <li
          key={step.step_number}
          className="rounded-xl border border-slate-200/80 bg-[#F8FAFC]/65 px-3.5 py-2.5"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0C4A6E] font-mono text-[10px] font-semibold text-white">
              {step.step_number}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#0C4A6E]">{step.title}</p>
                {step.property_used && (
                  <span className="rounded border border-[#BAE6FD] bg-[#F0F9FF] px-1.5 py-0.5 text-[10px] font-medium text-[#0284C7]">
                    {step.property_used}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-600">
                {step.explanation}
              </p>
              {step.latex && (
                <div className="mt-1.5 overflow-x-auto rounded-lg border border-[#BAE6FD] bg-white px-3 py-1.5 text-[#0C4A6E]">
                  <MathFormula latex={step.latex} className="text-xs" />
                </div>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
