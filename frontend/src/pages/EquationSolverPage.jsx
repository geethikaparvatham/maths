import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  GitBranch,
  Layers,
  ListOrdered,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Sigma,
} from "lucide-react";
import { useState } from "react";
import { ArgandPlaneGraph } from "../components/ArgandPlaneGraph.jsx";
import { BackendOfflineBanner } from "../components/BackendOfflineBanner.jsx";
import { EquationEditor } from "../components/EquationEditor.jsx";
import { GraphAnalysisPanel } from "../components/GraphAnalysisPanel.jsx";
import { InteractiveGraph } from "../components/InteractiveGraph.jsx";
import { MathFormula } from "../components/MathFormula.jsx";
import { NormalizedEquationPanel } from "../components/NormalizedEquationPanel.jsx";
import { Badge } from "../components/ui/Badge.jsx";
import { Button } from "../components/ui/Button.jsx";
import { Card } from "../components/ui/Card.jsx";
import { Tabs } from "../components/ui/Tabs.jsx";

const WORKSPACE_TABS = [
  { id: "solution", label: "Solution", icon: ListOrdered },
  { id: "analysis", label: "Analysis", icon: ClipboardList },
  { id: "verify", label: "Roots & Verify", icon: ShieldCheck },
];

const METHOD_TABS = [
  { id: "factorization", label: "Factorization", icon: GitBranch },
  { id: "substitution", label: "Substitution", icon: Sigma },
  { id: "symmetrical", label: "Symmetry", icon: Layers },
  { id: "numerical", label: "Numerical", icon: Activity },
];

/**
 * Unified one-click Equation Solver workspace combining:
 * equation input, prominent final answer, step-by-step calculations,
 * equation analysis, root analysis & verification, interactive Plotly graph,
 * automatic derivative graph analysis, and separate Argand plane (when complex roots exist).
 */
export function EquationSolverPage({
  equation,
  onEquationChange,
  selectedExampleId,
  onSelectExampleId,
  solverState,
  apiStatus,
  onRefreshApi,
}) {
  const {
    normalizedResult,
    analysisData,
    solveData,
    verificationData,
    verificationSource,
    graphData,
    graphAnalysisData,
    selectedMethodTab,
    workflowPhase,
    isSwitchingMethod,
    isVerifying,
    isLoadingGraph,
    validationState,
    apiError,
    verifyError,
    runFullWorkflow,
    clearAll,
    switchMethod,
    verifyComputed,
    verifyCustom,
    refetchGraphDomain,
  } = solverState;

  const [activeTab, setActiveTab] = useState("solution");
  const [customRootsInput, setCustomRootsInput] = useState("");

  const isBusy = workflowPhase !== "idle";
  const allRoots = solveData?.roots || [];
  const realRootsCount = allRoots.filter((r) => r.is_real).length;
  const complexRoots = allRoots.filter((r) => !r.is_real);
  const totalMultiplicity = allRoots.reduce((sum, r) => sum + (r.multiplicity || 1), 0);
  const activeMethodData = solveData?.all_methods?.[selectedMethodTab] || null;
  const reciprocalPairs = solveData?.reciprocal_pairs || [];

  const handleLoadExample = (example) => {
    if (isBusy) return;
    onEquationChange(example.equation);
    onSelectExampleId(example.id);
    runFullWorkflow(example.equation, "auto");
  };

  const handleVerifyCustomSubmit = (e) => {
    e.preventDefault();
    verifyCustom(customRootsInput);
  };

  return (
    <div className="space-y-5">
      {apiStatus === "offline" && (
        <BackendOfflineBanner onRetry={onRefreshApi} isChecking={false} />
      )}

      {/* Equation Input */}
      <EquationEditor
        equation={equation}
        onEquationChange={(next) => {
          onEquationChange(next);
          if (selectedExampleId) onSelectExampleId("");
        }}
        onAnalyze={() => runFullWorkflow(equation, "auto")}
        onClear={() => {
          setCustomRootsInput("");
          clearAll();
        }}
        onLoadExample={handleLoadExample}
        selectedExampleId={selectedExampleId}
        validationError={validationState.message}
        validationHint={validationState.hint}
        validationPosition={validationState.position}
        isLoading={isBusy}
        loadingLabel={workflowPhase === "analyzing" ? "ANALYZING…" : "SOLVING…"}
      />

      {/* Live pipeline progress */}
      {isBusy && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C7D6F7] bg-[#EEF3FF] px-4 py-2.5 text-xs text-[#101B35]"
        >
          <div className="flex items-center gap-2.5">
            <LoaderCircle className="h-4 w-4 animate-spin text-[#2449C5]" aria-hidden="true" />
            <span className="font-semibold">
              {workflowPhase === "analyzing"
                ? "Analyzing degree, coefficients, and reciprocal symmetry…"
                : "Calculating roots, solution steps, verification, graph & derivatives…"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-medium">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                workflowPhase === "solving"
                  ? "border-[#2449C5] bg-[#2449C5] text-white"
                  : "border-[#C7D6F7] bg-white text-[#101B35]"
              }`}
            >
              {workflowPhase === "solving" && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
              1. Analyze
            </span>
            <span className="text-[#93C5FD]">→</span>
            <span
              className={`rounded-full border px-2.5 py-0.5 ${
                workflowPhase === "solving"
                  ? "border-[#C7D6F7] bg-white text-[#101B35]"
                  : "border-slate-200 bg-slate-100 text-slate-500"
              }`}
            >
              2. Solve &amp; Graph
            </span>
          </div>
        </div>
      )}

      {apiError && (
        <div role="alert" className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#101B35]/35 bg-[#EEF3FF] px-4 py-3 text-xs text-[#101B35]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#101B35]" aria-hidden="true" />
            <div>
              <p className="font-semibold text-[#101B35]">API Request Failed</p>
              <p className="mt-0.5 text-slate-700">{apiError}</p>
            </div>
          </div>
          {equation.trim() && (
            <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => runFullWorkflow(equation, "auto")} disabled={isBusy}>
              Retry
            </Button>
          )}
        </div>
      )}

      {/* Always-visible Final Answer Banner + 4-Card Summary Strip */}
      {solveData && (
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          aria-label="Final answer summary"
          className="overflow-hidden rounded-2xl border border-[#C7D6F7] bg-white shadow-[0_2px_12px_rgba(23,59,112,0.06)]"
        >
          <div className="h-1 w-full bg-[#101B35]" aria-hidden="true" />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#101B35]">
                    Final Answer
                  </span>
                  <Badge tone={analysisData?.symmetry?.is_reciprocal ? "navy" : analysisData?.symmetry?.is_anti_reciprocal ? "blue" : "slate"}>
                    {analysisData?.symmetry?.label}
                  </Badge>
                  {analysisData?.recommended_method && (
                    <Badge tone="slate" className="capitalize">
                      Method: {analysisData.recommended_method}
                    </Badge>
                  )}
                  {verificationData && (
                    <Badge tone={verificationData.all_verified ? "primary" : "outline"}>
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      {verificationData.verified_count}/{verificationData.total_roots_checked} Verified
                    </Badge>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {allRoots.map((root, idx) => (
                    <span
                      key={idx}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs ${
                        root.is_real
                          ? "border-[#C7D6F7] bg-[#EEF3FF] text-[#101B35]"
                          : "border-[#D6E0FA] bg-white text-[#101B35]"
                      }`}
                    >
                      <span className="text-[10px] font-semibold text-[#2449C5]">x =</span>
                      {root.exact_latex ? (
                        <MathFormula latex={root.exact_latex} className="text-xs" />
                      ) : (
                        <span className="font-mono text-xs">{root.approx_text}</span>
                      )}
                      {root.multiplicity > 1 && (
                        <span className="font-mono text-[10px] font-semibold text-[#101B35]">(×{root.multiplicity})</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {analysisData && (
              <dl className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3.5 lg:grid-cols-4">
                <SummaryStat
                  label="Degree & Structure"
                  value={`Degree ${analysisData.degree}`}
                  sub={analysisData.polynomial_structure}
                />
                <SummaryStat
                  label="Classification"
                  value={analysisData.symmetry.label}
                  sub={`Parity: ${analysisData.symmetry.parity}`}
                />
                <SummaryStat
                  label="Root Breakdown"
                  value={`${realRootsCount} Real · ${complexRoots.length} Complex`}
                  sub={`${totalMultiplicity} total (incl. multiplicity)`}
                />
                <SummaryStat
                  label="Verification Status"
                  value={
                    verificationData
                      ? `${verificationData.verified_count}/${verificationData.total_roots_checked} Verified`
                      : "Pending"
                  }
                  sub={
                    verificationData?.all_verified
                      ? "All residuals pass tolerance"
                      : "Check Roots & Verify tab"
                  }
                />
              </dl>
            )}
          </div>
        </motion.section>
      )}

      {/* Normalized polynomial details */}
      {normalizedResult && (
        <NormalizedEquationPanel normalized={normalizedResult} apiStatus={apiStatus} />
      )}

      {/* Tabs */}
      <Tabs
        tabs={WORKSPACE_TABS}
        activeTab={activeTab}
        onChange={setActiveTab}
        variant="underline"
        ariaLabel="Solver workspace sections"
      />

      {/* Side-by-side main workspace: Solution/Analysis/Verify (left) + Graph & Graph Analysis (right) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div key={activeTab} className="animate-panel-in space-y-4 xl:col-span-6">
          {activeTab === "solution" && (
            <Card
              title="Step-by-Step Mathematical Solution"
              subtitle={
                activeMethodData
                  ? activeMethodData.status_note
                  : "Enter an equation above and click SOLVE to generate step-by-step calculations."
              }
              action={
                isSwitchingMethod && (
                  <Badge tone="primary">
                    <LoaderCircle className="h-3 w-3 animate-spin" aria-hidden="true" />
                    Updating…
                  </Badge>
                )
              }
              padding="sm"
            >
              <Tabs
                tabs={METHOD_TABS}
                activeTab={selectedMethodTab}
                onChange={switchMethod}
                variant="pills"
                ariaLabel="Solving methods"
              />

              {activeMethodData ? (
                <div className="mt-4 space-y-3">
                  {!activeMethodData.applicable && (
                    <div className="rounded-lg border border-[#C7D6F7] bg-[#EEF3FF] px-3.5 py-2.5 text-xs text-[#101B35]">
                      {activeMethodData.status_note}
                    </div>
                  )}

                  <ol className="relative space-y-2.5 before:absolute before:bottom-4 before:left-[18px] before:top-4 before:w-px before:bg-[#D6E0FA]">
                    {activeMethodData.steps.map((step) => (
                      <li
                        key={step.step_number}
                        className="relative rounded-lg border border-slate-200/85 bg-white px-3.5 py-3 shadow-[0_1px_1px_rgba(15,36,68,0.02)]"
                      >
                        <div className="flex items-start gap-3">
                          <span className="relative z-10 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#101B35] font-mono text-[10px] font-semibold text-white ring-4 ring-white">
                            {step.step_number}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#101B35]">{step.title}</p>
                            {(step.property_used || step.operation) && (
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {step.property_used && (
                                  <Badge tone="primary">{step.property_used}</Badge>
                                )}
                                {step.operation && (
                                  <Badge tone="slate">{step.operation}</Badge>
                                )}
                              </div>
                            )}
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.explanation}</p>
                            {step.latex && (
                              <div className="equation-plate mt-2 overflow-x-auto rounded-md px-3 py-2 text-slate-900">
                                <MathFormula displayMode latex={step.latex} />
                              </div>
                            )}
                            {!step.latex && step.plain_text && (
                              <p className="mt-1.5 overflow-x-auto rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-700">
                                {step.plain_text}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>

                  {activeMethodData.reduced_equation_latex && (
                    <div className="rounded-lg border border-[#C7D6F7] bg-[#EEF3FF] px-3.5 py-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#101B35]">
                        Reduced Equation (y = x + 1/x)
                      </p>
                      <div className="mt-1 overflow-x-auto text-slate-900">
                        <MathFormula displayMode latex={`R(y) = ${activeMethodData.reduced_equation_latex}`} />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">
                  No equation solved yet. Enter a polynomial above or pick an example from the dropdown.
                </p>
              )}
            </Card>
          )}

          {activeTab === "analysis" && (
            <Card
              title="Automatic Equation Analysis"
              subtitle={
                analysisData
                  ? analysisData.symmetry.explanation
                  : "Degree, coefficients, structure, missing terms, and reciprocal checks."
              }
              action={
                analysisData ? (
                  <Badge tone={analysisData.symmetry.is_reciprocal ? "navy" : analysisData.symmetry.is_anti_reciprocal ? "blue" : "slate"}>
                    {analysisData.symmetry.classification.replace("_", "-")}
                  </Badge>
                ) : (
                  <Badge tone="slate">Idle</Badge>
                )
              }
            >
              {analysisData ? (
                <div className="space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Polynomial Structure
                    </span>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {analysisData.polynomial_structure}
                    </p>
                  </div>

                  <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    <PropBox label="Degree" value={String(analysisData.degree)} />
                    <PropBox label="Leading Coeff." value={analysisData.leading_coefficient} />
                    <PropBox label="Constant Term" value={analysisData.constant_term} />
                    <PropBox label="Missing Powers" value={analysisData.missing_powers.length ? analysisData.missing_powers.map((p) => (p === 0 ? "const" : p === 1 ? "x" : `x^${p}`)).join(", ") : "None"} />
                    <PropBox label="Parity" value={analysisData.symmetry.parity} />
                    <PropBox label="Best Method" value={analysisData.recommended_method} />
                  </dl>

                  <div className="equation-plate overflow-x-auto rounded-lg px-3.5 py-2.5 text-slate-900">
                    <MathFormula displayMode latex={analysisData.symmetry.identity_check_latex} />
                  </div>

                  {analysisData.symmetry.matching_pairs.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Matching Symmetry Pairs
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {analysisData.symmetry.matching_pairs.map((p) => (
                          <Badge key={p} tone="primary">{p}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {analysisData.symmetry.violating_pairs.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Symmetry Violations
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {analysisData.symmetry.violating_pairs.map((p) => (
                          <Badge key={p} tone="outline">{p}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Applicable Methods
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {analysisData.applicable_methods.map((m) => (
                        <Badge key={m} tone="blue" className="capitalize">{m}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Click SOLVE to run automatic polynomial analysis.</p>
              )}
            </Card>
          )}

          {activeTab === "verify" && (
            <>
              <Card
                title="Root Analysis"
                subtitle={
                  allRoots.length > 0
                    ? `${allRoots.filter((r) => r.is_real).length} real distinct · ${complexRoots.length} complex distinct`
                    : "Real, complex, exact, approximate, and multiplicity details."
                }
                padding="none"
              >
                {allRoots.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Exact</th>
                          <th className="px-4 py-2.5 font-semibold">Decimal</th>
                          <th className="px-4 py-2.5 font-semibold">Type</th>
                          <th className="px-4 py-2.5 font-semibold">Mult.</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
                        {allRoots.map((root, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/80">
                            <td className="px-4 py-2.5 text-slate-900">
                              {root.exact_latex ? <MathFormula latex={root.exact_latex} /> : <span className="font-mono text-slate-400">Approx</span>}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">{root.approx_text}</td>
                            <td className="px-4 py-2.5">
                              <Badge tone={root.is_real ? "primary" : "blue"}>
                                {root.is_real ? "Real" : root.is_unit_circle ? "Complex |z|=1" : "Complex"}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-slate-700">{root.multiplicity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-5 py-4 text-xs text-slate-500">No roots computed yet.</p>
                )}

                {reciprocalPairs.length > 0 && (analysisData?.symmetry?.is_reciprocal || analysisData?.symmetry?.is_anti_reciprocal) && (
                  <div className="border-t border-slate-100 px-4 py-3 space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Reciprocal Root Pairing
                    </p>
                    {reciprocalPairs.map((pair, idx) => (
                      <div key={idx} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-[11px]">
                        <span className="font-mono font-semibold text-slate-800">
                          {pair.root_2 ? `(${pair.root_1}, ${pair.root_2})` : pair.root_1}
                        </span>
                        <span className="text-slate-600">{pair.explanation}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card
                title="Root Verification"
                subtitle={verificationData ? `${verificationData.verified_count}/${verificationData.total_roots_checked} verified · ${verificationSource}` : "Substitutes each root into the original polynomial P(x)."}
                action={
                  <Button variant="subtle" size="sm" icon={isVerifying ? LoaderCircle : FlaskConical} onClick={verifyComputed} disabled={!solveData || isVerifying} className={isVerifying ? "[&>svg]:animate-spin" : ""}>
                    {isVerifying ? "Verifying…" : "Verify Roots"}
                  </Button>
                }
              >
                <form onSubmit={handleVerifyCustomSubmit} className="mb-3.5 flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label htmlFor="candidate-roots-input" className="mb-1 block text-[11px] font-medium text-slate-600">
                      Test custom candidate root(s)
                    </label>
                    <input
                      id="candidate-roots-input"
                      type="text"
                      value={customRootsInput}
                      onChange={(e) => setCustomRootsInput(e.target.value)}
                      placeholder="e.g. 2, 3  or  2 + sqrt(3), 1/2 - sqrt(3)*i/2"
                      className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 font-mono text-xs focus:border-[#2449C5] focus:outline-none"
                    />
                  </div>
                  <Button type="submit" variant="secondary" size="sm" disabled={(!analysisData && !normalizedResult) || isVerifying} className="h-8">
                    Check
                  </Button>
                </form>

                {verifyError && <p role="alert" className="mb-3 text-xs font-medium text-[#101B35]">{verifyError}</p>}

                {verificationData ? (
                  <div className="space-y-3">
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Root</th>
                            <th className="px-3 py-2 font-semibold">Substitution</th>
                            <th className="px-3 py-2 font-semibold">Residual</th>
                            <th className="px-3 py-2 font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
                          {verificationData.items.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/80">
                              <td className="px-3 py-2 text-slate-900"><MathFormula latex={item.root_latex} /></td>
                              <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{item.substitution_text}</td>
                              <td className="px-3 py-2 font-mono text-[11px] text-slate-600">
                                {item.exact_zero === true ? "0 (exact)" : item.residual_abs.toExponential(2)}
                              </td>
                              <td className="px-3 py-2">
                                <Badge tone={item.status === "verified_exact" ? "navy" : item.status === "verified_approx" ? "primary" : "outline"}>
                                  {item.status === "verified_exact" ? "Exact" : item.status === "verified_approx" ? "Approx" : "Failed"}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">Click SOLVE to run verification automatically.</p>
                )}
              </Card>
            </>
          )}
        </div>

        {/* Right column stays persistently mounted for smooth Plotly updates */}
        <div className="space-y-4 xl:col-span-6">
          <InteractiveGraph
            graphData={graphData}
            roots={allRoots}
            isLoadingGraph={isLoadingGraph}
            onRefetchDomain={refetchGraphDomain}
          />
          <GraphAnalysisPanel analysis={graphAnalysisData} compact />
          {complexRoots.length > 0 && <ArgandPlaneGraph roots={allRoots} />}
        </div>
      </div>
    </div>
  );
}

function SummaryStat({ label, value, sub }) {
  return (
    <div className="rounded-xl border border-[#D6E0FA] bg-[#EEF3FF]/60 px-3.5 py-2.5">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-[#101B35]/75">{label}</dt>
      <dd className="mt-0.5 truncate text-xs font-semibold text-[#101B35]" title={value}>{value}</dd>
      {sub && <dd className="mt-0.5 truncate text-[10.5px] text-slate-600" title={sub}>{sub}</dd>}
    </div>
  );
}

function PropBox({ label, value }) {
  return (
    <div className="rounded-lg border border-[#D6E0FA] bg-[#EEF3FF]/50 px-3 py-2">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-[#101B35]/70">{label}</dt>
      <dd className="mt-0.5 truncate font-mono text-xs font-semibold capitalize text-[#101B35]" title={value}>{value}</dd>
    </div>
  );
}
