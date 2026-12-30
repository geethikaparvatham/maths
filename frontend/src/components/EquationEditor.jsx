import { useMemo } from "react";
import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button } from "./ui/Button.jsx";
import { Card } from "./ui/Card.jsx";
import {
  MAX_INPUT_LENGTH,
  MAX_SUPPORTED_DEGREE,
  parseAndNormalizeEquation,
} from "../utils/equationInput/index.js";
import { EXAMPLE_EQUATIONS } from "../data/mathContent.js";

/**
 * Clean polynomial equation input workbench with safe syntax parsing (no eval),
 * SOLVE / CLEAR buttons, optional example selector, and subtle sample suggestion chips.
 */
export function EquationEditor({
  equation,
  onEquationChange,
  onAnalyze,
  onClear,
  onLoadExample,
  selectedExampleId,
  validationError,
  validationHint,
  validationPosition,
  isLoading = false,
  loadingLabel = "SOLVING…",
}) {
  const liveCheck = useMemo(() => {
    if (!equation.trim()) return null;
    return parseAndNormalizeEquation(equation);
  }, [equation]);

  const displayError = validationError || "";
  const displayHint = validationHint || "";

  const handleSubmit = (event) => {
    event.preventDefault();
    onAnalyze();
  };

  return (
    <Card
      title="Polynomial Equation Solver"
      subtitle={`Supports integers, decimals, and fractions in x up to degree ${MAX_SUPPORTED_DEGREE}.`}
      action={
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#2449C5]" aria-hidden="true" />
          <label htmlFor="example-selector" className="sr-only">
            Load example equation
          </label>
          <select
            id="example-selector"
            value={selectedExampleId}
            disabled={isLoading}
            onChange={(e) => {
              const found = EXAMPLE_EQUATIONS.find((ex) => ex.id === e.target.value);
              if (found) onLoadExample(found);
            }}
            className="h-8 rounded-[10px] border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#172033] focus:border-[#2449C5] focus:outline-none focus:ring-2 focus:ring-[#3565E8]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">Choose example…</option>
            {EXAMPLE_EQUATIONS.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.label}
              </option>
            ))}
          </select>
        </div>
      }
      padding="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="equation-input" className="sr-only">
              Polynomial equation in x
            </label>
            <input
              id="equation-input"
              type="text"
              maxLength={MAX_INPUT_LENGTH + 20}
              value={equation}
              onChange={(e) => onEquationChange(e.target.value)}
              placeholder="e.g. x^4 - 5x^2 + 4 = 0  or  1/2 x^4 - 3/4 x^2 + 1/2 = 0"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(displayError)}
              aria-describedby={displayError ? "equation-error-msg" : "equation-syntax-help"}
              className={`h-12 w-full rounded-[10px] border bg-white pl-12 pr-9 font-mono text-[14px] text-[#172033] placeholder:font-sans placeholder:text-xs placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 ${
                displayError
                  ? "border-[#101B35] focus:border-[#101B35] focus:ring-[#101B35]/15"
                  : liveCheck?.ok
                    ? "border-[#3565E8] focus:border-[#2449C5] focus:ring-[#3565E8]/20"
                    : "border-[#E5E7EB] focus:border-[#2449C5] focus:ring-[#3565E8]/20"
              }`}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 border-r border-[#E5E7EB] pr-2 font-serif text-sm italic text-[#64748B]"
            >
              ƒ(x)
            </span>
            {liveCheck && (
              <span
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                title={liveCheck.ok ? "Valid polynomial syntax" : liveCheck.error.message}
              >
                {liveCheck.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-[#101B35]" aria-hidden="true" />
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              icon={isLoading ? LoaderCircle : Play}
              disabled={isLoading}
              className={`h-12 min-w-[116px] font-semibold tracking-wide ${isLoading ? "[&>svg]:animate-spin" : ""}`}
            >
              {isLoading ? loadingLabel : "SOLVE"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              icon={RotateCcw}
              onClick={onClear}
              className="h-12"
            >
              CLEAR
            </Button>
          </div>
        </div>

        {/* Validation error banner */}
        {displayError && (
          <div
            id="equation-error-msg"
            role="alert"
            className="flex items-start gap-2.5 rounded-[10px] border border-[#101B35]/30 bg-[#EEF3FF] px-3.5 py-2.5 text-xs text-[#172033]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#101B35]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold text-[#101B35]">
                {displayError}
                {typeof validationPosition === "number" && (
                  <span className="ml-1.5 font-mono text-[11px] font-normal text-[#2449C5]">
                    (col {validationPosition + 1})
                  </span>
                )}
              </p>
              {displayHint && <p className="mt-0.5 text-[#64748B]">{displayHint}</p>}
            </div>
          </div>
        )}

        <p id="equation-syntax-help" className="text-[11px] text-[#64748B]">
          Supported: integer, decimal (<code className="font-mono">0.5</code>), and fractional (<code className="font-mono">1/2</code>) coefficients · powers (<code className="font-mono">x^4</code>, <code className="font-mono">x⁴</code>) · missing terms · negative signs · <code className="font-mono">LHS = RHS</code>. Parsed safely without <code className="font-mono">eval()</code>.
        </p>
      </form>
    </Card>
  );
}
