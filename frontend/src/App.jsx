import { MotionConfig } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { MainLayout } from "./layouts/MainLayout.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { EquationSolverPage } from "./pages/EquationSolverPage.jsx";
import { SolvingMethodsPage } from "./pages/SolvingMethodsPage.jsx";
import { GraphAnalysisPage } from "./pages/GraphAnalysisPage.jsx";
import { AboutPage } from "./pages/AboutPage.jsx";
import { useBackendHealth } from "./hooks/useBackendHealth.js";
import {
  analyzeEquation,
  fetchGraphData,
  solveEquation,
  verifyEquation,
} from "./services/api.js";
import { FOUR_METHOD_CONFIGS, SAMPLE_EQUATIONS } from "./data/mathContent.js";
import { parseAndNormalizeEquation } from "./utils/equationInput/index.js";

const VALID_METHODS = new Set(FOUR_METHOD_CONFIGS.map((m) => m.id));

function MethodRouteWrapper({ showcaseState, onTryInSolver, apiStatus, onRefreshApi }) {
  const { methodId } = useParams();
  const navigate = useNavigate();

  if (!methodId || !VALID_METHODS.has(methodId)) {
    return <Navigate to="/methods/factorization" replace />;
  }

  return (
    <SolvingMethodsPage
      selectedMethod={methodId}
      onBackToSolver={() => navigate("/solver")}
      showcaseState={showcaseState}
      onTryInSolver={onTryInSolver}
      apiStatus={apiStatus}
      onRefreshApi={onRefreshApi}
    />
  );
}

/**
 * Root app component powered by React Router with shared live FastAPI solver,
 * graph analysis, and per-method showcase state.
 */
export function App() {
  const health = useBackendHealth();
  const location = useLocation();
  const routerNavigate = useNavigate();

  const [equation, setEquation] = useState("");
  const [selectedExampleId, setSelectedExampleId] = useState("");

  // Shared live backend refs
  const workflowAbortRef = useRef(null);
  const methodAbortRef = useRef(null);
  const verifyAbortRef = useRef(null);
  const graphAbortRef = useRef(null);
  const showcaseControllersRef = useRef({});
  const workflowBusyRef = useRef(false);
  const methodBusyRef = useRef(false);
  const verifyBusyRef = useRef(false);
  const graphBusyRef = useRef(false);

  const [normalizedResult, setNormalizedResult] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [solveData, setSolveData] = useState(null);
  const [verificationData, setVerificationData] = useState(null);
  const [verificationSource, setVerificationSource] = useState("");
  const [graphData, setGraphData] = useState(null);
  const [graphAnalysisData, setGraphAnalysisData] = useState(null);
  const [selectedMethodTab, setSelectedMethodTab] = useState("factorization");
  const [workflowPhase, setWorkflowPhase] = useState("idle");
  const [isSwitchingMethod, setIsSwitchingMethod] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isLoadingGraph, setIsLoadingGraph] = useState(false);
  const [validationState, setValidationState] = useState({ message: "", hint: "", position: null });
  const [apiError, setApiError] = useState("");
  const [verifyError, setVerifyError] = useState("");

  const [showcaseData, setShowcaseData] = useState({});
  const [showcaseLoadingMap, setShowcaseLoadingMap] = useState({});
  const [showcaseErrors, setShowcaseErrors] = useState({});

  const showcaseDataRef = useRef(showcaseData);
  showcaseDataRef.current = showcaseData;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [location.pathname]);

  useEffect(() => {
    const controllersMap = showcaseControllersRef.current;
    return () => {
      if (workflowAbortRef.current) workflowAbortRef.current.abort();
      if (methodAbortRef.current) methodAbortRef.current.abort();
      if (verifyAbortRef.current) verifyAbortRef.current.abort();
      if (graphAbortRef.current) graphAbortRef.current.abort();
      Object.values(controllersMap).forEach((ctrl) => ctrl?.abort());
      Object.keys(controllersMap).forEach((k) => delete controllersMap[k]);
    };
  }, []);

  const loadMethodById = useCallback(async (methodId, force = false, customEquation = null) => {
    const cfg = FOUR_METHOD_CONFIGS.find((c) => c.id === methodId);
    if (!cfg) return;

    const targetEquation = customEquation ? customEquation.trim() : cfg.equation;
    const isDefaultEquation = targetEquation === cfg.equation;

    if (!force && !customEquation && showcaseDataRef.current[methodId]) return;
    if (!force && !customEquation && showcaseControllersRef.current[methodId]) return;

    if (showcaseControllersRef.current[methodId]) {
      showcaseControllersRef.current[methodId].abort();
    }

    const controller = new AbortController();
    showcaseControllersRef.current[methodId] = controller;

    setShowcaseLoadingMap((prev) => ({ ...prev, [methodId]: true }));
    setShowcaseErrors((prev) => {
      if (!prev[methodId]) return prev;
      const copy = { ...prev };
      delete copy[methodId];
      return copy;
    });

    try {
      const graphOpts = isDefaultEquation
        ? {
            xMin: cfg.viewBounds.xMin,
            xMax: cfg.viewBounds.xMax,
            numPoints: 350,
          }
        : { numPoints: 350 };

      const [solve, graph] = await Promise.all([
        solveEquation(targetEquation, cfg.id, controller.signal),
        fetchGraphData(targetEquation, graphOpts, controller.signal),
      ]);

      if (controller.signal.aborted) return;

      setShowcaseData((prev) => ({
        ...prev,
        [methodId]: { solve, graph, isCustom: !isDefaultEquation, inputEquation: targetEquation },
      }));
    } catch (err) {
      if (err.name === "AbortError" || controller.signal.aborted) return;
      setShowcaseErrors((prev) => ({
        ...prev,
        [methodId]: err.message || `Failed to load ${cfg.name}.`,
      }));
    } finally {
      if (showcaseControllersRef.current[methodId] === controller) {
        delete showcaseControllersRef.current[methodId];
        setShowcaseLoadingMap((prev) => ({ ...prev, [methodId]: false }));
      }
    }
  }, []);

  const loadAllMethods = useCallback(
    (force = false) => {
      FOUR_METHOD_CONFIGS.forEach((cfg) => {
        loadMethodById(cfg.id, force);
      });
    },
    [loadMethodById]
  );

  const runFullWorkflow = useCallback(async (rawEquation, preferredMethod = "auto") => {
    if (workflowBusyRef.current) return;
    const parsed = parseAndNormalizeEquation(rawEquation);
    if (!parsed.ok) {
      setValidationState({
        message: parsed.error.message,
        hint: parsed.error.hint,
        position: parsed.error.position,
      });
      return;
    }

    setValidationState({ message: "", hint: "", position: null });
    setApiError("");
    setVerifyError("");
    setNormalizedResult(parsed.data);

    if (workflowAbortRef.current) workflowAbortRef.current.abort();
    const controller = new AbortController();
    workflowAbortRef.current = controller;
    workflowBusyRef.current = true;

    try {
      setWorkflowPhase("analyzing");
      const analysis = await analyzeEquation(parsed.data.normalizedEquation, controller.signal);
      setAnalysisData(analysis);

      setWorkflowPhase("solving");
      const res = await solveEquation(parsed.data.normalizedEquation, preferredMethod, controller.signal);
      setAnalysisData(res.analysis);
      setSolveData(res);
      setVerificationData(res.verification);
      setVerificationSource("Verified automatically during solve");
      setGraphData(res.graph);
      setGraphAnalysisData(res.graph_analysis);
      setSelectedMethodTab(res.selected_method || "factorization");
    } catch (err) {
      if (err.name === "AbortError") return;
      setSolveData(null);
      setGraphData(null);
      setGraphAnalysisData(null);
      if (err.status === 422) {
        setValidationState({ message: err.message, hint: err.hint || "", position: err.position ?? null });
      } else {
        setApiError(err.message || "Unable to solve equation on backend.");
      }
    } finally {
      if (workflowAbortRef.current === controller) {
        workflowBusyRef.current = false;
        setWorkflowPhase("idle");
      }
    }
  }, []);

  const clearAll = useCallback(() => {
    if (workflowAbortRef.current) workflowAbortRef.current.abort();
    if (methodAbortRef.current) methodAbortRef.current.abort();
    if (verifyAbortRef.current) verifyAbortRef.current.abort();
    if (graphAbortRef.current) graphAbortRef.current.abort();
    workflowBusyRef.current = false;
    methodBusyRef.current = false;
    verifyBusyRef.current = false;
    graphBusyRef.current = false;
    setEquation("");
    setSelectedExampleId("");
    setNormalizedResult(null);
    setAnalysisData(null);
    setSolveData(null);
    setVerificationData(null);
    setVerificationSource("");
    setGraphData(null);
    setGraphAnalysisData(null);
    setValidationState({ message: "", hint: "", position: null });
    setApiError("");
    setVerifyError("");
    setWorkflowPhase("idle");
    setIsSwitchingMethod(false);
    setIsVerifying(false);
    setIsLoadingGraph(false);
  }, []);

  const switchMethod = useCallback(async (methodId) => {
    if (methodId === selectedMethodTab) return;
    setSelectedMethodTab(methodId);
    const activeEq = analysisData?.normalized_equation || normalizedResult?.normalizedEquation;
    if (!activeEq || !solveData || methodBusyRef.current || workflowBusyRef.current) return;

    if (methodAbortRef.current) methodAbortRef.current.abort();
    const controller = new AbortController();
    methodAbortRef.current = controller;
    methodBusyRef.current = true;
    setIsSwitchingMethod(true);
    try {
      const updated = await solveEquation(activeEq, methodId, controller.signal);
      setSolveData(updated);
      setAnalysisData(updated.analysis);
      setGraphData(updated.graph);
      setGraphAnalysisData(updated.graph_analysis);
    } catch (err) {
      if (err.name !== "AbortError") setApiError(err.message || `Failed to load ${methodId} method.`);
    } finally {
      if (methodAbortRef.current === controller) {
        methodBusyRef.current = false;
        setIsSwitchingMethod(false);
      }
    }
  }, [analysisData, normalizedResult, selectedMethodTab, solveData]);

  const verifyComputed = useCallback(async () => {
    const activeEq = analysisData?.normalized_equation || normalizedResult?.normalizedEquation;
    if (!activeEq || verifyBusyRef.current) return;
    if (verifyAbortRef.current) verifyAbortRef.current.abort();
    const controller = new AbortController();
    verifyAbortRef.current = controller;
    verifyBusyRef.current = true;
    setIsVerifying(true);
    setVerifyError("");
    try {
      const result = await verifyEquation(activeEq, null, controller.signal);
      setVerificationData(result.verification);
      setVerificationSource("POST /api/equations/verify");
    } catch (err) {
      if (err.name !== "AbortError") setVerifyError(err.message || "Verification failed.");
    } finally {
      if (verifyAbortRef.current === controller) {
        verifyBusyRef.current = false;
        setIsVerifying(false);
      }
    }
  }, [analysisData, normalizedResult]);

  const verifyCustom = useCallback(async (rawInput) => {
    const activeEq = analysisData?.normalized_equation || normalizedResult?.normalizedEquation;
    if (!activeEq || verifyBusyRef.current) return;
    const candidates = rawInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (!candidates.length) {
      setVerifyError("Enter one or more comma-separated candidate roots.");
      return;
    }
    if (verifyAbortRef.current) verifyAbortRef.current.abort();
    const controller = new AbortController();
    verifyAbortRef.current = controller;
    verifyBusyRef.current = true;
    setIsVerifying(true);
    setVerifyError("");
    try {
      const result = await verifyEquation(activeEq, candidates, controller.signal);
      setVerificationData(result.verification);
      setVerificationSource(`Custom candidates (${candidates.length})`);
    } catch (err) {
      if (err.name !== "AbortError") setVerifyError(err.hint ? `${err.message} ${err.hint}` : err.message);
    } finally {
      if (verifyAbortRef.current === controller) {
        verifyBusyRef.current = false;
        setIsVerifying(false);
      }
    }
  }, [analysisData, normalizedResult]);

  const refetchGraphDomain = useCallback(async (xMin, xMax) => {
    const activeEq = analysisData?.normalized_equation || normalizedResult?.normalizedEquation;
    if (!activeEq || graphBusyRef.current) return;
    if (graphAbortRef.current) graphAbortRef.current.abort();
    const controller = new AbortController();
    graphAbortRef.current = controller;
    graphBusyRef.current = true;
    setIsLoadingGraph(true);
    try {
      const opts = { numPoints: 400 };
      if (typeof xMin === "number" && typeof xMax === "number") {
        opts.xMin = xMin;
        opts.xMax = xMax;
      }
      const next = await fetchGraphData(activeEq, opts, controller.signal);
      setGraphData(next);
    } catch (err) {
      if (err.name !== "AbortError") setApiError(err.message || "Failed to update graph domain.");
    } finally {
      if (graphAbortRef.current === controller) {
        graphBusyRef.current = false;
        setIsLoadingGraph(false);
      }
    }
  }, [analysisData, normalizedResult]);

  const handleTryMethodInSolver = useCallback(
    (eq, methodId) => {
      const matched = SAMPLE_EQUATIONS.find((item) => item.equation === eq);
      setEquation(eq);
      setSelectedExampleId(matched ? matched.id : "");
      routerNavigate("/solver");
      runFullWorkflow(eq, methodId || "auto");
    },
    [routerNavigate, runFullWorkflow]
  );

  const isLoadingShowcase = FOUR_METHOD_CONFIGS.some((c) => Boolean(showcaseLoadingMap[c.id]));

  const solverState = {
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
  };

  const clearMethodById = useCallback((methodId) => {
    if (showcaseControllersRef.current[methodId]) {
      showcaseControllersRef.current[methodId].abort();
      delete showcaseControllersRef.current[methodId];
    }
    setShowcaseLoadingMap((prev) => ({ ...prev, [methodId]: false }));
    setShowcaseData((prev) => {
      if (!prev[methodId]) return prev;
      const copy = { ...prev };
      delete copy[methodId];
      return copy;
    });
    setShowcaseErrors((prev) => {
      if (!prev[methodId]) return prev;
      const copy = { ...prev };
      delete copy[methodId];
      return copy;
    });
  }, []);

  const showcaseState = {
    data: showcaseData,
    isLoading: isLoadingShowcase,
    loadingMap: showcaseLoadingMap,
    errors: showcaseErrors,
    retry: () => loadAllMethods(true),
    retryMethod: (methodId) => loadMethodById(methodId, true),
    ensureMethod: (methodId) => loadMethodById(methodId, false),
    solveMethodEquation: (methodId, customEq) => loadMethodById(methodId, true, customEq),
    clearMethod: clearMethodById,
  };

  return (
    <MotionConfig reducedMotion="user">
      {location.pathname === "/" ? (
        <HomePage />
      ) : (
        <MainLayout apiStatus={health.status} onRefreshApi={health.refresh}>
          <div key={location.pathname} className="animate-panel-in">
            <Routes>
              <Route
                path="/solver"
                element={
                  <EquationSolverPage
                    equation={equation}
                    onEquationChange={setEquation}
                    selectedExampleId={selectedExampleId}
                    onSelectExampleId={setSelectedExampleId}
                    solverState={solverState}
                    apiStatus={health.status}
                    onRefreshApi={health.refresh}
                  />
                }
              />
              <Route path="/methods" element={<Navigate to="/methods/factorization" replace />} />
              <Route
                path="/methods/:methodId"
                element={
                  <MethodRouteWrapper
                    showcaseState={showcaseState}
                    onTryInSolver={handleTryMethodInSolver}
                    apiStatus={health.status}
                    onRefreshApi={health.refresh}
                  />
                }
              />
              <Route
                path="/graphs"
                element={
                  <GraphAnalysisPage
                    equation={equation}
                    onEquationChange={setEquation}
                    selectedExampleId={selectedExampleId}
                    onSelectExampleId={setSelectedExampleId}
                    solverState={solverState}
                    apiStatus={health.status}
                    onRefreshApi={health.refresh}
                  />
                }
              />
              <Route path="/about" element={<AboutPage health={health} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </MainLayout>
      )}
    </MotionConfig>
  );
}

export default App;
