import { ArgandPlaneGraph } from "../components/ArgandPlaneGraph.jsx";
import { BackendOfflineBanner } from "../components/BackendOfflineBanner.jsx";
import { EquationEditor } from "../components/EquationEditor.jsx";
import { GraphAnalysisPanel } from "../components/GraphAnalysisPanel.jsx";
import { InteractiveGraph } from "../components/InteractiveGraph.jsx";

/**
 * Focused full-width visualization & derivative-analysis page.
 */
export function GraphAnalysisPage({
  equation,
  onEquationChange,
  selectedExampleId,
  onSelectExampleId,
  solverState,
  apiStatus,
  onRefreshApi,
}) {
  const {
    solveData,
    graphData,
    graphAnalysisData,
    workflowPhase,
    isLoadingGraph,
    validationState,
    runFullWorkflow,
    clearAll,
    refetchGraphDomain,
  } = solverState;

  const allRoots = solveData?.roots || [];
  const complexRoots = allRoots.filter((r) => !r.is_real);

  return (
    <div className="space-y-5">
      {apiStatus === "offline" && (
        <BackendOfflineBanner onRetry={onRefreshApi} isChecking={false} />
      )}

      <EquationEditor
        equation={equation}
        onEquationChange={(next) => {
          onEquationChange(next);
          if (selectedExampleId) onSelectExampleId("");
        }}
        onAnalyze={() => runFullWorkflow(equation, "auto")}
        onClear={clearAll}
        onLoadExample={(ex) => {
          onEquationChange(ex.equation);
          onSelectExampleId(ex.id);
          runFullWorkflow(ex.equation, "auto");
        }}
        selectedExampleId={selectedExampleId}
        validationError={validationState.message}
        validationHint={validationState.hint}
        validationPosition={validationState.position}
        isLoading={workflowPhase !== "idle"}
        loadingLabel={workflowPhase === "analyzing" ? "ANALYZING…" : "GRAPHING…"}
      />

      <InteractiveGraph
        graphData={graphData}
        roots={allRoots}
        isLoadingGraph={isLoadingGraph}
        onRefetchDomain={refetchGraphDomain}
        tall
      />

      <GraphAnalysisPanel analysis={graphAnalysisData} />

      {complexRoots.length > 0 && <ArgandPlaneGraph roots={allRoots} />}
    </div>
  );
}
