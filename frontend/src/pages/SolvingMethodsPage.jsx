import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  LoaderCircle,
  Play,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { ArgandPlaneGraph } from "../components/ArgandPlaneGraph.jsx";
import { BackendOfflineBanner } from "../components/BackendOfflineBanner.jsx";
import { GraphAnalysisPanel } from "../components/GraphAnalysisPanel.jsx";
import { MathFormula } from "../components/MathFormula.jsx";
import { FactorizationMethodSection } from "../components/methods/FactorizationMethodSection.jsx";
import { MethodEquationAnalysis } from "../components/methods/MethodEquationAnalysis.jsx";
import { NumericalMethodSection } from "../components/methods/NumericalMethodSection.jsx";
import { SubstitutionMethodSection } from "../components/methods/SubstitutionMethodSection.jsx";
import { SymmetryMethodSection } from "../components/methods/SymmetryMethodSection.jsx";
import { Badge } from "../components/ui/Badge.jsx";
import { Button } from "../components/ui/Button.jsx";
import { FOUR_METHOD_CONFIGS } from "../data/mathContent.js";
import { MAX_INPUT_LENGTH, parseAndNormalizeEquation } from "../utils/equationInput/index.js";

const SECTION_COMPONENTS = {
  factorization: FactorizationMethodSection,
  substitution: SubstitutionMethodSection,
  symmetrical: SymmetryMethodSection,
  numerical: NumericalMethodSection,
};

/**
 * Dedicated independent workspace page for ONE selected solving method.
 * Starts with a blank equation input box — waits until the user enters an
 * equation and clicks SOLVE before computing results.
 */
export function SolvingMethodsPage({
  selectedMethod = "factorization",
  onBackToSolver,
  showcaseState,
  onTryInSolver,
  apiStatus,
  onRefreshApi,
}) {
  const {
    data = {},
    loadingMap = {},
    errors = {},
    solveMethodEquation,
    clearMethod,
  } = showcaseState;

  const activeConfig =
    FOUR_METHOD_CONFIGS.find((c) => c.id === selectedMethod) || FOUR_METHOD_CONFIGS[0];
  const methodId = activeConfig.id;
  const entry = data[methodId];
  const isBusy = Boolean(loadingMap[methodId]);
  const error = errors[methodId];
  const SectionComponent = SECTION_COMPONENTS[methodId];

  const [equationInput, setEquationInput] = useState(
    () => data[methodId]?.inputEquation || ""
  );
  const [inputError, setInputError] = useState("");

  useEffect(() => {
    setEquationInput(data[methodId]?.inputEquation || "");
    setInputError("");
    // Sync input cleanly when switching between methods.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [methodId]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = parseAndNormalizeEquation(equationInput);
    if (!parsed.ok) {
      setInputError(parsed.error.message);
      return;
    }
    setInputError("");
    if (solveMethodEquation) {
      solveMethodEquation(methodId, parsed.data.normalizedEquation);
    }
  };

  const handleClear = () => {
    setEquationInput("");
    setInputError("");
    if (clearMethod) {
      clearMethod(methodId);
    }
  };

  const handleRetry = () => {
    onRefreshApi();
    if (equationInput.trim() && solveMethodEquation) {
      solveMethodEquation(methodId, equationInput.trim());
    }
  };

  const activeEquationText = entry?.inputEquation || "";
  const activeMethodDetail = entry?.solve?.all_methods?.[methodId];

  return (
    <div className="space-y-5">
      {apiStatus === "offline" && (
        <BackendOfflineBanner onRetry={handleRetry} isChecking={false} />
      )}

      {/* Consistent Page Header: Breadcrumb + Method Number + Title + Short Description */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(12,74,110,0.04)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
            <button
              type="button"
              onClick={onBackToSolver}
              className="hover:text-[#0284C7] hover:underline"
            >
              Smart Solver
            </button>
            <ChevronRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
            <span>Solving Methods</span>
            <ChevronRight className="h-3 w-3 text-slate-400" aria-hidden="true" />
            <span className="font-semibold text-[#0C4A6E]">{activeConfig.name}</span>
          </nav>

          <Button
            type="button"
            variant="subtle"
            size="sm"
            icon={ArrowLeft}
            onClick={onBackToSolver}
          >
            Equation Solver
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Badge tone="navy">{activeConfig.badge}</Badge>
          {entry?.solve?.verification && (
            <Badge tone={entry.solve.verification.all_verified ? "primary" : "outline"}>
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              {entry.solve.verification.verified_count}/{entry.solve.verification.total_roots_checked} Verified
            </Badge>
          )}
          {entry?.solve?.analysis?.symmetry && (
            <Badge tone="slate">
              {entry.solve.analysis.symmetry.label} · Degree {entry.solve.analysis.degree}
            </Badge>
          )}
        </div>

        <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-[#0C4A6E]">
          {activeConfig.name}
        </h2>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#64748B] sm:text-sm">
          {activeConfig.howItWorks}
        </p>
      </section>

      {/* Blank Equation Input Box + Final Computed Roots */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(12,74,110,0.03)] sm:p-5 lg:col-span-6">
          <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/75">
            Enter Equation
          </span>

          <form onSubmit={handleSubmit} className="mt-2 space-y-2" noValidate>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <label htmlFor={`method-eq-input-${methodId}`} className="sr-only">
                  Enter polynomial equation for {activeConfig.name}
                </label>
                <input
                  id={`method-eq-input-${methodId}`}
                  type="text"
                  maxLength={MAX_INPUT_LENGTH + 20}
                  value={equationInput}
                  onChange={(e) => {
                    setEquationInput(e.target.value);
                    if (inputError) setInputError("");
                  }}
                  placeholder={`e.g. ${activeConfig.equation}`}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(inputError)}
                  className={`h-10 w-full rounded-[10px] border bg-white pl-10 pr-3 font-mono text-[13px] text-[#0C4A6E] placeholder:font-sans placeholder:text-xs placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 ${
                    inputError
                      ? "border-[#0C4A6E] focus:border-[#0C4A6E] focus:ring-[#0C4A6E]/15"
                      : "border-[#E5E7EB] focus:border-[#0284C7] focus:ring-[#0EA5E9]/20"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 border-r border-[#E5E7EB] pr-1.5 font-serif text-xs italic text-[#64748B]"
                >
                  ƒ(x)
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  icon={isBusy ? LoaderCircle : Play}
                  disabled={isBusy}
                  className={`h-10 px-4 text-xs font-semibold ${isBusy ? "[&>svg]:animate-spin" : ""}`}
                >
                  {isBusy ? "SOLVING…" : "SOLVE"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  icon={RotateCcw}
                  onClick={handleClear}
                  disabled={isBusy || (!equationInput && !entry)}
                  title="Clear equation and results"
                  aria-label="Clear equation"
                  className="h-10 px-2.5"
                />
              </div>
            </div>

            {inputError && (
              <p role="alert" className="text-[11px] font-medium text-[#0C4A6E]">
                {inputError}
              </p>
            )}
          </form>

          <p className="mt-2 text-[11px] text-[#64748B]">
            Best for: {activeConfig.bestFor}
          </p>
        </div>

        <div className="rounded-xl border border-[#BAE6FD] bg-white p-4 shadow-[0_1px_3px_rgba(12,74,110,0.03)] sm:p-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#0C4A6E]/75">
              Final Computed Roots
            </span>
            {entry && (
              <span className="text-[11px] font-medium text-[#0284C7]">
                {entry.solve.roots.filter((r) => r.is_real).length} Real
                {entry.solve.roots.some((r) => !r.is_real)
                  ? ` · ${entry.solve.roots.filter((r) => !r.is_real).length} Complex`
                  : ""}
              </span>
            )}
          </div>
          {entry ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {entry.solve.roots.map((root, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs ${
                    root.is_real
                      ? "border-[#BAE6FD] bg-[#F0F9FF] text-[#0C4A6E]"
                      : "border-[#E0F2FE] bg-white text-[#0C4A6E]"
                  }`}
                >
                  <span className="text-[10px] font-semibold text-[#0284C7]">x =</span>
                  {root.exact_latex ? (
                    <MathFormula latex={root.exact_latex} className="text-xs" />
                  ) : (
                    <span className="font-mono text-xs">{root.approx_text}</span>
                  )}
                  {root.multiplicity > 1 && (
                    <span className="font-mono text-[10px] font-semibold text-[#0C4A6E]">
                      (×{root.multiplicity})
                    </span>
                  )}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#64748B]">
              Enter an equation above and click <strong className="text-[#0C4A6E]">SOLVE</strong> to compute roots.
            </p>
          )}
        </div>
      </section>

      {/* Non-applicable notice if user enters e.g. a non-reciprocal equation on Substitution */}
      {activeMethodDetail && !activeMethodDetail.applicable && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-3 text-xs text-[#0C4A6E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]" aria-hidden="true" />
          <p>{activeMethodDetail.status_note}</p>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0C4A6E]/30 bg-[#F0F9FF] px-4 py-3 text-xs text-[#0C4A6E]"
        >
          <span>{error}</span>
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={handleRetry}>
            Retry
          </Button>
        </div>
      )}

      {/* Loading / Results */}
      {isBusy && !entry ? (
        <div className="flex h-52 flex-col items-center justify-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white text-xs text-[#64748B]">
          <LoaderCircle className="h-6 w-6 animate-spin text-[#0284C7]" aria-hidden="true" />
          <span>
            Solving with <strong className="text-[#0C4A6E]">{activeConfig.name}</strong>…
          </span>
        </div>
      ) : entry && SectionComponent ? (
        <div key={`${methodId}-${entry.solve.analysis.normalized_equation}`} className="animate-panel-in space-y-5">
          {/* Equation Analysis */}
          <MethodEquationAnalysis analysis={entry.solve.analysis} />

          {/* Method-Specific Intermediate Calculations, Steps, Root Verification & Interactive Graph */}
          <SectionComponent
            config={{
              ...activeConfig,
              equation: activeEquationText,
              viewBounds: entry.isCustom ? null : activeConfig.viewBounds,
            }}
            data={entry}
            onTryInSolver={onTryInSolver}
            focused
          />

          {/* Full Derivative-Based Graph Analysis */}
          <GraphAnalysisPanel analysis={entry.solve.graph_analysis} />

          {/* Separate Argand Plane when complex roots exist */}
          {entry.solve.roots.some((r) => !r.is_real) && (
            <ArgandPlaneGraph roots={entry.solve.roots} />
          )}
        </div>
      ) : null}
    </div>
  );
}
