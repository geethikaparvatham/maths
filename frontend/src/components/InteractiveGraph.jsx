import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Grid,
  Hand,
  LoaderCircle,
  MapPin,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Tag,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Card } from "./ui/Card.jsx";
import { Badge } from "./ui/Badge.jsx";
import { Button } from "./ui/Button.jsx";

const ANIMATION_DURATION_MS = 1400;

/**
 * Interactive Plotly.js polynomial graph y = P(x) powered by backend NumPy points.
 * Supports progressive left-to-right drawing animation (Play/Pause/Replay/Reset),
 * real root markers, local max / local min / stationary inflection turning-point
 * markers, zoom/pan/grid/axis-label toggles, live hover coordinates, and dynamic domain re-fetch.
 */
export function InteractiveGraph({
  graphData,
  roots = [],
  isLoadingGraph = false,
  onRefetchDomain,
  tall = false,
}) {
  const plotRef = useRef(null);
  const plotlyRef = useRef(null);
  const rafRef = useRef(null);
  const progressRef = useRef(0);
  const lastFrameTimeRef = useRef(null);
  const graphDataRef = useRef(graphData);
  graphDataRef.current = graphData;

  const [plotlyReady, setPlotlyReady] = useState(false);
  const [plotlyError, setPlotlyError] = useState(false);

  const [showGrid, setShowGrid] = useState(true);
  const [showAxisLabels, setShowAxisLabels] = useState(true);
  const [showRootMarkers, setShowRootMarkers] = useState(true);
  const [showTurningPoints, setShowTurningPoints] = useState(true);
  const [dragMode, setDragMode] = useState("pan");

  const [domainMinInput, setDomainMinInput] = useState("-4");
  const [domainMaxInput, setDomainMaxInput] = useState("4");
  const [domainError, setDomainError] = useState("");
  const [cursorCoords, setCursorCoords] = useState({ x: null, y: null });

  const [animState, setAnimState] = useState("idle");
  const [progress, setProgress] = useState(0);

  const enrichedMarkers = useMemo(() => {
    if (!graphData?.root_markers?.length) return [];
    const realRoots = roots.filter((r) => r.is_real);
    return graphData.root_markers.map((marker) => {
      const matched = realRoots.find(
        (r) => Math.abs(r.approx_real - marker.x) < 1e-3
      );
      return {
        ...marker,
        exactText: matched?.exact_text || (marker.source === "exact" ? marker.label : null),
        multiplicity: matched?.multiplicity ?? marker.multiplicity ?? 1,
        isExact: matched ? matched.is_exact : marker.source === "exact",
        isTangent: marker.is_tangent || (matched ? matched.multiplicity % 2 === 0 : false),
      };
    });
  }, [graphData, roots]);

  const turningMarkers = useMemo(
    () => graphData?.turning_point_markers || [],
    [graphData]
  );

  const enrichedMarkersRef = useRef(enrichedMarkers);
  enrichedMarkersRef.current = enrichedMarkers;
  const turningMarkersRef = useRef(turningMarkers);
  turningMarkersRef.current = turningMarkers;

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastFrameTimeRef.current = null;
  }, []);

  const buildFeatureTraces = useCallback((rMarkers, tpMarkers, visibleUpToX, showRoots, showTP) => {
    const simpleExact = [];
    const repeatedExact = [];
    const numericOnly = [];
    const localMax = [];
    const localMin = [];
    const statInf = [];

    if (showRoots) {
      for (const m of rMarkers) {
        if (visibleUpToX !== null && m.x > visibleUpToX) continue;
        if (!m.isExact) numericOnly.push(m);
        else if (m.multiplicity > 1) repeatedExact.push(m);
        else simpleExact.push(m);
      }
    }

    if (showTP) {
      for (const tp of tpMarkers) {
        if (visibleUpToX !== null && tp.x > visibleUpToX) continue;
        if (tp.kind === "local_maximum") localMax.push(tp);
        else if (tp.kind === "local_minimum") localMin.push(tp);
        else statInf.push(tp);
      }
    }

    const toRootHover = (m, kind) => {
      const exactLine = m.exactText ? `Exact: ${m.exactText}<br>` : "";
      return `<b>${kind}</b><br>${exactLine}(${Number(m.x).toFixed(5)}, 0)<br>Multiplicity: ${m.multiplicity}${m.isTangent ? " (tangent)" : ""}<extra></extra>`;
    };

    const toTPHover = (tp) =>
      `<b>${tp.label}</b><br>(${Number(tp.x).toFixed(4)}, ${Number(tp.y).toFixed(4)})<extra></extra>`;

    return [
      {
        name: "Real Root (Exact)",
        x: simpleExact.map((m) => m.x),
        y: simpleExact.map((m) => m.y),
        mode: "markers+text",
        type: "scatter",
        text: simpleExact.map((m) => m.exactText || m.label),
        textposition: "top center",
        textfont: { size: 10, color: "#0C4A6E" },
        marker: { size: 10, color: "#0284C7", symbol: "circle", line: { color: "#fff", width: 2 } },
        hovertemplate: simpleExact.map((m) => toRootHover(m, "Exact Real Root")),
      },
      {
        name: "Repeated Root",
        x: repeatedExact.map((m) => m.x),
        y: repeatedExact.map((m) => m.y),
        mode: "markers+text",
        type: "scatter",
        text: repeatedExact.map((m) => `${m.exactText || m.label} (×${m.multiplicity})`),
        textposition: "top center",
        textfont: { size: 10, color: "#0C4A6E" },
        marker: { size: 11, color: "#0C4A6E", symbol: "diamond", line: { color: "#fff", width: 2 } },
        hovertemplate: repeatedExact.map((m) => toRootHover(m, "Repeated Real Root")),
      },
      {
        name: "Numerical Approx.",
        x: numericOnly.map((m) => m.x),
        y: numericOnly.map((m) => m.y),
        mode: "markers+text",
        type: "scatter",
        text: numericOnly.map((m) => `≈ ${m.x.toFixed(3)}`),
        textposition: "bottom center",
        textfont: { size: 10, color: "#0EA5E9" },
        marker: { size: 10, color: "#F0F9FF", symbol: "circle", line: { color: "#0EA5E9", width: 2.2 } },
        hovertemplate: numericOnly.map((m) => toRootHover(m, "Numerical Real Root")),
      },
      {
        name: "Local Maximum",
        x: localMax.map((tp) => tp.x),
        y: localMax.map((tp) => tp.y),
        mode: "markers",
        type: "scatter",
        marker: { size: 10, color: "#0369A1", symbol: "triangle-up", line: { color: "#fff", width: 1.6 } },
        hovertemplate: localMax.map(toTPHover),
      },
      {
        name: "Local Minimum",
        x: localMin.map((tp) => tp.x),
        y: localMin.map((tp) => tp.y),
        mode: "markers",
        type: "scatter",
        marker: { size: 10, color: "#38BDF8", symbol: "triangle-down", line: { color: "#0C4A6E", width: 1.1 } },
        hovertemplate: localMin.map(toTPHover),
      },
      {
        name: "Stationary Inflection",
        x: statInf.map((tp) => tp.x),
        y: statInf.map((tp) => tp.y),
        mode: "markers",
        type: "scatter",
        marker: { size: 9, color: "#7DD3FC", symbol: "square", line: { color: "#0C4A6E", width: 1.3 } },
        hovertemplate: statInf.map(toTPHover),
      },
    ];
  }, []);

  const applyDrawFraction = useCallback(
    (frac) => {
      const Plotly = plotlyRef.current;
      const el = plotRef.current;
      const data = graphDataRef.current;
      if (!Plotly || !el || !data?.points?.length) return;

      const pts = data.points;
      const count = frac <= 0 ? 0 : Math.min(pts.length, Math.max(2, Math.ceil(frac * pts.length)));
      const sliced = pts.slice(0, count);
      const currentX = count > 0 ? sliced[sliced.length - 1].x : null;

      const traces = buildFeatureTraces(
        enrichedMarkersRef.current,
        turningMarkersRef.current,
        frac >= 1 ? null : currentX,
        showRootMarkers,
        showTurningPoints
      );

      Plotly.restyle(
        el,
        {
          x: [sliced.map((p) => p.x), ...traces.map((t) => t.x)],
          y: [sliced.map((p) => p.y), ...traces.map((t) => t.y)],
          text: [[], traces[0].text, traces[1].text, traces[2].text, [], [], []],
          hovertemplate: [
            "x = %{x:.4f}<br>P(x) = %{y:.4f}<extra>y = P(x)</extra>",
            ...traces.map((t) => t.hovertemplate),
          ],
        },
        [0, 1, 2, 3, 4, 5, 6]
      );
    },
    [buildFeatureTraces, showRootMarkers, showTurningPoints]
  );

  const startAnimation = useCallback(
    (fromFrac = 0) => {
      if (!graphDataRef.current?.points?.length || !plotlyRef.current || !plotRef.current) return;
      stopRaf();
      progressRef.current = fromFrac;
      setProgress(fromFrac);
      setAnimState("playing");
      applyDrawFraction(fromFrac);

      const step = (ts) => {
        if (lastFrameTimeRef.current === null) lastFrameTimeRef.current = ts;
        const dt = ts - lastFrameTimeRef.current;
        lastFrameTimeRef.current = ts;
        const nextFrac = Math.min(1, progressRef.current + dt / ANIMATION_DURATION_MS);
        progressRef.current = nextFrac;
        setProgress(nextFrac);
        applyDrawFraction(nextFrac);

        if (nextFrac < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
          lastFrameTimeRef.current = null;
          setAnimState("complete");
        }
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [applyDrawFraction, stopRaf]
  );

  const handlePause = () => {
    stopRaf();
    setAnimState((prev) => (prev === "playing" ? "paused" : prev));
  };

  const handlePlay = () => {
    if (!graphData?.points?.length) return;
    if (animState === "paused" && progressRef.current > 0 && progressRef.current < 1) {
      startAnimation(progressRef.current);
    } else {
      startAnimation(0);
    }
  };

  const handleResetAnimation = () => {
    stopRaf();
    progressRef.current = 0;
    setProgress(0);
    setAnimState(graphData?.points?.length ? "paused" : "idle");
    if (graphData?.points?.length) applyDrawFraction(0);
  };

  // Mount Plotly.js lazily once
  useEffect(() => {
    let active = true;
    const container = plotRef.current;

    import("plotly.js-dist-min")
      .then((mod) => {
        if (!active || !container) return;
        const Plotly = mod.default || mod;
        plotlyRef.current = Plotly;

        const initialTraces = [
          {
            name: "y = P(x)",
            x: [],
            y: [],
            mode: "lines",
            type: "scatter",
            line: { color: "#0C4A6E", width: 2.35 },
            hovertemplate: "x = %{x:.4f}<br>P(x) = %{y:.4f}<extra>y = P(x)</extra>",
          },
          ...buildFeatureTraces([], [], null, true, true),
        ];

        Plotly.newPlot(
          container,
          initialTraces,
          buildBaseLayout({ xRange: [-4, 4], yRange: [-6, 6], showGrid: true, showAxisLabels: true, dragMode: "pan" }),
          { responsive: true, displayModeBar: false, scrollZoom: true }
        ).then(() => {
          if (!active) return;
          setPlotlyReady(true);
          container.on("plotly_relayout", (ev) => {
            if (typeof ev["xaxis.range[0]"] === "number") {
              setDomainMinInput(String(Number(ev["xaxis.range[0]"].toFixed(2))));
            }
            if (typeof ev["xaxis.range[1]"] === "number") {
              setDomainMaxInput(String(Number(ev["xaxis.range[1]"].toFixed(2))));
            }
          });
        });
      })
      .catch(() => {
        if (active) setPlotlyError(true);
      });

    return () => {
      active = false;
      stopRaf();
      if (plotlyRef.current && container) {
        try {
          plotlyRef.current.purge(container);
        } catch {
          // Ignore teardown errors.
        }
      }
    };
    // Mount once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current) return;
    stopRaf();

    if (!graphData?.points?.length) {
      progressRef.current = 0;
      setProgress(0);
      setAnimState("idle");
      setDomainMinInput("-4");
      setDomainMaxInput("4");
      plotlyRef.current.restyle(
        plotRef.current,
        {
          x: [[], [], [], [], [], [], []],
          y: [[], [], [], [], [], [], []],
          text: [[], [], [], [], [], [], []],
        },
        [0, 1, 2, 3, 4, 5, 6]
      );
      plotlyRef.current.relayout(plotRef.current, {
        "xaxis.range": [-4, 4],
        "yaxis.range": [-6, 6],
      });
      return;
    }

    setDomainMinInput(String(graphData.x_min));
    setDomainMaxInput(String(graphData.x_max));
    setDomainError("");

    plotlyRef.current.relayout(plotRef.current, {
      "xaxis.range": [graphData.x_min, graphData.x_max],
      "yaxis.range": [graphData.y_min_suggested, graphData.y_max_suggested],
    });

    startAnimation(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graphData, plotlyReady]);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current) return;
    plotlyRef.current.relayout(plotRef.current, {
      "xaxis.showgrid": showGrid,
      "yaxis.showgrid": showGrid,
      "xaxis.title.text": showAxisLabels ? "x" : "",
      "yaxis.title.text": showAxisLabels ? "P(x)" : "",
      dragmode: dragMode,
    });
  }, [showGrid, showAxisLabels, dragMode, plotlyReady]);

  useEffect(() => {
    if (!plotlyReady || !graphData?.points?.length) return;
    applyDrawFraction(progressRef.current);
  }, [showRootMarkers, showTurningPoints, plotlyReady, graphData, applyDrawFraction]);

  const handleMouseMove = (event) => {
    const el = plotRef.current;
    if (!el?._fullLayout) return;
    const rect = el.getBoundingClientRect();
    const { xaxis, yaxis } = el._fullLayout;
    if (!xaxis || !yaxis) return;
    const px = event.clientX - rect.left - xaxis._offset;
    const py = event.clientY - rect.top - yaxis._offset;
    if (px < 0 || py < 0 || px > xaxis._length || py > yaxis._length) {
      setCursorCoords({ x: null, y: null });
      return;
    }
    setCursorCoords({ x: xaxis.p2d(px), y: yaxis.p2d(py) });
  };

  const handleZoom = (factor) => {
    const el = plotRef.current;
    const Plotly = plotlyRef.current;
    if (!el?._fullLayout || !Plotly) return;
    const [x0, x1] = el._fullLayout.xaxis.range;
    const [y0, y1] = el._fullLayout.yaxis.range;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const hx = Math.max(0.15, ((x1 - x0) / 2) * factor);
    const hy = Math.max(0.25, ((y1 - y0) / 2) * factor);
    Plotly.relayout(el, { "xaxis.range": [cx - hx, cx + hx], "yaxis.range": [cy - hy, cy + hy] });
  };

  const handleResetAxes = () => {
    const el = plotRef.current;
    const Plotly = plotlyRef.current;
    if (!el || !Plotly) return;
    if (graphData) {
      Plotly.relayout(el, {
        "xaxis.range": [graphData.x_min, graphData.x_max],
        "yaxis.range": [graphData.y_min_suggested, graphData.y_max_suggested],
      });
    } else {
      Plotly.relayout(el, { "xaxis.range": [-4, 4], "yaxis.range": [-6, 6] });
    }
  };

  const handleApplyDomain = (event) => {
    event.preventDefault();
    const minVal = Number(domainMinInput);
    const maxVal = Number(domainMaxInput);
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      setDomainError("Enter valid numeric domain bounds.");
      return;
    }
    if (minVal >= maxVal) {
      setDomainError("x min must be strictly less than x max.");
      return;
    }
    if (maxVal - minVal > 500) {
      setDomainError("Interval width cannot exceed 500.");
      return;
    }
    setDomainError("");
    if (graphData && onRefetchDomain) {
      onRefetchDomain(minVal, maxVal);
    } else if (plotlyRef.current && plotRef.current) {
      plotlyRef.current.relayout(plotRef.current, { "xaxis.range": [minVal, maxVal] });
    }
  };

  const hasData = Boolean(graphData?.points?.length);
  const currentDrawX = useMemo(() => {
    if (!hasData || progress <= 0) return null;
    const idx = Math.min(graphData.points.length - 1, Math.max(0, Math.ceil(progress * graphData.points.length) - 1));
    return graphData.points[idx].x;
  }, [graphData, hasData, progress]);

  return (
    <Card
      title="Interactive Graph · y = P(x)"
      subtitle={
        hasData
          ? `${graphData.num_points} NumPy points on [${graphData.x_min}, ${graphData.x_max}]`
          : "Real-time Plotly.js curve, roots, and turning points"
      }
      action={<Badge tone={hasData ? "primary" : "blue"}>{isLoadingGraph ? "Updating…" : hasData ? "Live Plot" : "Ready"}</Badge>}
      padding="none"
    >
      {/* Animation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {animState === "playing" ? (
            <Button variant="subtle" size="sm" icon={Pause} onClick={handlePause} disabled={!hasData} className="h-7 px-2.5 text-[11px]">
              Pause
            </Button>
          ) : (
            <Button variant="primary" size="sm" icon={Play} onClick={handlePlay} disabled={!hasData} className="h-7 px-2.5 text-[11px]">
              {animState === "paused" && progress > 0 && progress < 1 ? "Resume" : "Play"}
            </Button>
          )}
          <Button variant="secondary" size="sm" icon={RefreshCw} onClick={() => startAnimation(0)} disabled={!hasData} className="h-7 px-2.5 text-[11px]">
            Replay
          </Button>
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={handleResetAnimation} disabled={!hasData} className="h-7 px-2.5 text-[11px]">
            Reset
          </Button>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
          {hasData && (
            <span className="font-mono text-slate-600">
              {Math.round(progress * 100)}%{currentDrawX !== null ? ` · x=${currentDrawX.toFixed(2)}` : ""}
            </span>
          )}
          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full rounded-full bg-[#0284C7] transition-[width] duration-75" style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        </div>
      </div>

      {/* View controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2">
        <div className="flex flex-wrap items-center gap-1">
          <ToggleBtn active={showGrid} onClick={() => setShowGrid((v) => !v)} icon={Grid} label="Grid" />
          <ToggleBtn active={showAxisLabels} onClick={() => setShowAxisLabels((v) => !v)} icon={Tag} label="Labels" />
          <ToggleBtn active={showRootMarkers} onClick={() => setShowRootMarkers((v) => !v)} icon={MapPin} label="Roots" />
          <ToggleBtn active={showTurningPoints} onClick={() => setShowTurningPoints((v) => !v)} icon={Activity} label="Turning Pts" />
          <button
            type="button"
            aria-pressed={dragMode === "zoom"}
            onClick={() => setDragMode((m) => (m === "pan" ? "zoom" : "pan"))}
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors ${
              dragMode === "pan" ? "border-slate-300 bg-slate-100 text-[#0C4A6E]" : "border-[#7DD3FC] bg-[#F0F9FF] text-[#0C4A6E]"
            }`}
          >
            <Hand className="h-3 w-3" aria-hidden="true" />
            {dragMode === "pan" ? "Pan" : "Box Zoom"}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoom(0.65)}
            title="Zoom in"
            aria-label="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300/90 bg-white text-[#0C4A6E] shadow-[0_1px_1px_rgba(15,36,68,0.03)] transition-colors hover:border-[#BAE6FD] hover:bg-[#F0F9FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]/30"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.45)}
            title="Zoom out"
            aria-label="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-300/90 bg-white text-[#0C4A6E] shadow-[0_1px_1px_rgba(15,36,68,0.03)] transition-colors hover:border-[#BAE6FD] hover:bg-[#F0F9FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]/30"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <Button variant="secondary" size="sm" onClick={handleResetAxes} title="Reset graph axes" className="h-7 gap-1 px-2 text-[11px]">
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Reset Axes
          </Button>
        </div>
      </div>

      {/* Domain input */}
      <form onSubmit={handleApplyDomain} className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2 text-xs text-slate-600">
        <span className="font-medium text-slate-500">Domain:</span>
        <label className="inline-flex items-center gap-1">
          <span>x min</span>
          <input type="number" step="any" value={domainMinInput} onChange={(e) => setDomainMinInput(e.target.value)} className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 font-mono text-xs text-[#0C4A6E] focus:border-[#0284C7] focus:outline-none" />
        </label>
        <label className="inline-flex items-center gap-1">
          <span>x max</span>
          <input type="number" step="any" value={domainMaxInput} onChange={(e) => setDomainMaxInput(e.target.value)} className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 font-mono text-xs text-[#0C4A6E] focus:border-[#0284C7] focus:outline-none" />
        </label>
        <Button type="submit" variant="secondary" size="sm" className="h-7 px-2.5 text-[11px]" disabled={isLoadingGraph}>
          Apply
        </Button>
        {hasData && onRefetchDomain && (
          <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-[11px]" onClick={() => onRefetchDomain(null, null)} disabled={isLoadingGraph}>
            Auto-Scale
          </Button>
        )}
        {domainError && <span className="text-[11px] font-medium text-[#0C4A6E]">{domainError}</span>}
      </form>

      {/* Canvas */}
      <div className="relative bg-white" onMouseMove={handleMouseMove} onMouseLeave={() => setCursorCoords({ x: null, y: null })}>
        <div ref={plotRef} className={`${tall ? "h-[430px]" : "h-[330px]"} w-full`} />
        {(!plotlyReady || isLoadingGraph) && !plotlyError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-white/80 text-xs text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin text-[#0284C7]" aria-hidden="true" />
            <span>{isLoadingGraph ? "Updating graph from backend…" : "Loading Plotly.js…"}</span>
          </div>
        )}
        {plotlyError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white px-6 text-center text-xs text-[#0C4A6E]">
            Failed to load Plotly.js.
          </div>
        )}
        {plotlyReady && !hasData && !isLoadingGraph && (
          <div className="pointer-events-none absolute inset-x-0 bottom-12 flex justify-center px-4">
            <div className="rounded-lg border border-slate-200/90 bg-white/95 px-3 py-2 text-center shadow-xs">
              <p className="text-[11px] font-medium text-slate-700">Enter an equation and click SOLVE</p>
              <p className="mt-0.5 text-[10px] text-slate-500">Curve, roots, and turning points are computed live by FastAPI</p>
            </div>
          </div>
        )}
      </div>

      {/* Compact legend & live cursor */}
      <div className="space-y-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />Exact root</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rotate-45 bg-[#0C4A6E]" />Repeated root</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-0 w-0 border-x-[5px] border-b-[9px] border-x-transparent border-b-[#0369A1]" />Local max</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-0 w-0 border-x-[5px] border-t-[9px] border-x-transparent border-t-[#38BDF8]" />Local min</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border-2 border-[#0EA5E9] bg-[#F0F9FF]" />Approx.</span>
        </div>

        {hasData && graphData.notes?.length > 0 && (
          <p className="text-[11px] text-slate-500">{graphData.notes.join(" ")}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#BAE6FD] bg-white px-3 py-1.5 font-mono text-[11px] text-slate-700 tabular-nums">
          <span>
            Cursor: <strong className="text-[#0C4A6E]">x = {cursorCoords.x !== null ? cursorCoords.x.toFixed(3) : "—"}</strong>
            <span className="mx-2 text-slate-300">|</span>
            <strong className="text-[#0284C7]">P(x) = {cursorCoords.y !== null ? cursorCoords.y.toFixed(3) : "—"}</strong>
          </span>
          <span className="font-sans text-[10px] text-slate-400">Scroll to zoom · Hover curve &amp; markers</span>
        </div>
      </div>
    </Card>
  );
}

function ToggleBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors ${
        active
          ? "border-[#BAE6FD] bg-[#F0F9FF] text-[#0C4A6E]"
          : "border-slate-200 bg-white text-slate-600 hover:bg-[#F0F9FF]"
      }`}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {label}
    </button>
  );
}

function buildBaseLayout({ xRange, yRange, showGrid, showAxisLabels, dragMode }) {
  return {
    margin: { t: 20, r: 18, b: 42, l: 50 },
    paper_bgcolor: "#ffffff",
    plot_bgcolor: "#ffffff",
    font: { family: "Inter, ui-sans-serif, system-ui, sans-serif", color: "#164E63" },
    dragmode: dragMode,
    showlegend: false,
    hoverlabel: {
      bgcolor: "#0C4A6E",
      bordercolor: "#0C4A6E",
      font: { family: "JetBrains Mono, ui-monospace, monospace", size: 11, color: "#F0F9FF" },
    },
    xaxis: {
      title: { text: showAxisLabels ? "x" : "", font: { size: 12, color: "#475569" } },
      range: xRange,
      showgrid: showGrid,
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.35,
      tickfont: { size: 10.5, color: "#64748b" },
      showspikes: true,
      spikemode: "across",
      spikethickness: 1,
      spikecolor: "#7DD3FC",
      spikedash: "dot",
    },
    yaxis: {
      title: { text: showAxisLabels ? "P(x)" : "", font: { size: 12, color: "#475569" } },
      range: yRange,
      showgrid: showGrid,
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.35,
      tickfont: { size: 10.5, color: "#64748b" },
      showspikes: true,
      spikemode: "across",
      spikethickness: 1,
      spikecolor: "#7DD3FC",
      spikedash: "dot",
    },
    hovermode: "closest",
  };
}
