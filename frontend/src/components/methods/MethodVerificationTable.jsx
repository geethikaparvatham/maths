import { CheckCircle2 } from "lucide-react";
import { MathFormula } from "../MathFormula.jsx";
import { Badge } from "../ui/Badge.jsx";

/**
 * Compact monochromatic-blue table displaying computed roots paired with
 * independent P(r) verification residuals from the FastAPI backend.
 */
export function MethodVerificationTable({
  roots = [],
  verification,
  showSubstitution = false,
}) {
  const items = verification?.items || [];

  return (
    <div className="overflow-hidden rounded-xl border border-[#D6E0FA] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-3.5 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#101B35]">
          Roots &amp; Verification
        </span>
        {verification && (
          <Badge tone={verification.all_verified ? "primary" : "outline"}>
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            {verification.verified_count}/{verification.total_roots_checked} Verified
          </Badge>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-100 bg-white text-[10px] uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3.5 py-2 font-semibold">Root</th>
              <th className="px-3 py-2 font-semibold">Decimal</th>
              {showSubstitution && <th className="px-3 py-2 font-semibold">Type</th>}
              <th className="px-3 py-2 font-semibold">Residual |P(r)|</th>
              <th className="px-3.5 py-2 font-semibold text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {roots.map((root, idx) => {
              const vItem = items[idx];
              return (
                <tr key={idx} className="hover:bg-[#EEF3FF]/45">
                  <td className="px-3.5 py-2 text-[#101B35]">
                    {root.exact_latex ? (
                      <MathFormula latex={root.exact_latex} className="text-xs" />
                    ) : (
                      <span className="font-mono text-[11px] text-[#101B35]">
                        {root.approx_text}
                      </span>
                    )}
                    {root.multiplicity > 1 && (
                      <span className="ml-1 font-mono text-[10px] text-[#2449C5]">
                        (×{root.multiplicity})
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-700">
                    {root.approx_text}
                  </td>
                  {showSubstitution && (
                    <td className="px-3 py-2">
                      <Badge tone={root.is_real ? "primary" : "blue"}>
                        {root.is_real ? "Real" : root.is_unit_circle ? "Complex |z|=1" : "Complex"}
                      </Badge>
                    </td>
                  )}
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                    {vItem
                      ? vItem.exact_zero === true
                        ? "0 (exact)"
                        : vItem.residual_abs === 0
                          ? "< 1e-15"
                          : vItem.residual_abs.toExponential(2)
                      : "—"}
                  </td>
                  <td className="px-3.5 py-2 text-right">
                    {vItem ? (
                      <Badge
                        tone={
                          vItem.status === "verified_exact"
                            ? "navy"
                            : vItem.status === "verified_approx"
                              ? "primary"
                              : "outline"
                        }
                      >
                        {vItem.status === "verified_exact"
                          ? "Exact"
                          : vItem.status === "verified_approx"
                            ? "Approx"
                            : "Failed"}
                      </Badge>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
