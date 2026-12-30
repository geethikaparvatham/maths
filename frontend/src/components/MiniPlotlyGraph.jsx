import { useEffect, useRef, useState } from "react";
import { Grid, Hand, LoaderCircle, Maximize2, ZoomIn, ZoomOut } from "lucide-react";

const ACCENT_LINE = {
  primary: "#0284C7",
  navy: "#0C4A6E",
  royal: "#0EA5E9",
  sky: "#0EA5E9",
};

/**
 * Compact, self-contained interactive Plotly.js graph using a strictly monochromatic
 * blue scientific theme. Supports exact/repeated/numerical root markers, local extrema,
 * optional reciprocal root-pair highlight brackets, zoom, pan, grid, hover, and reset.
 */
export function MiniPlotlyGraph({
  graphData,
  roots = [],
  reciprocalPairs = [],
  highlightReciprocalPairs = false,
  viewBounds = null,
  accent = "primary",
  heightClass = "h-[245px]",
}) {
  const plotRef = useRef(null);
  const plotlyRef = useRef(null);

  const [plotlyReady, setPlotlyReady] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [dragMode, setDragMode] = useState("pan");

  const defaultX = viewBounds
    ? [viewBounds.xMin, viewBounds.xMax]
    : graphData
      ? [graphData.x_min, graphData.x_max]
      : [-3, 3];
  const defaultY = viewBounds
    ? [viewBounds.yMin, viewBounds.yMax]
    : graphData
      ? [graphData.y_min_suggested, graphData.y_max_suggested]
      : [-5, 5];

  useEffect(() => {
    let active = true;
    const container = plotRef.current;

    import("plotly.js-dist-min").then((mod) => {
      if (!active || !container) return;
      const Plotly = mod.default || mod;
      plotlyRef.current = Plotly;

      Plotly.newPlot(container, [], buildLayout(defaultX, defaultY, showGrid, dragMode, [], []), {
        responsive: true,
        displayModeBar: false,
        scrollZoom: true,
      }).then(() => {
        if (active) setPlotlyReady(true);
      });
    });

    return () => {
      active = false;
      if (plotlyRef.current && container) {
        try {
          plotlyRef.current.purge(container);
        } catch {
          // Ignore teardown errors.
        }
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current || !graphData?.points?.length) {
      return;
    }

    const lineColor = ACCENT_LINE[accent] || ACCENT_LINE.primary;
    const curveTrace = {
      name: "y = P(x)",
      x: graphData.points.map((p) => p.x),
      y: graphData.points.map((p) => p.y),
      mode: "lines",
      type: "scatter",
      line: { color: lineColor, width: 2.35 },
      hovertemplate: "x = %{x:.4f}<br>P(x) = %{y:.4f}<extra>y = P(x)</extra>",
    };

    const realRoots = roots.filter((r) => r.is_real);
    const simpleExact = [];
    const repeatedExact = [];
    const numericOnly = [];

    for (const m of graphData.root_markers || []) {
      const matched = realRoots.find((r) => Math.abs(r.approx_real - m.x) < 1e-3);
      const item = {
        ...m,
        exactText: matched?.exact_text || (m.source === "exact" ? m.label : null),
        multiplicity: matched?.multiplicity ?? m.multiplicity ?? 1,
        isExact: matched ? matched.is_exact : m.source === "exact",
      };
      if (!item.isExact) numericOnly.push(item);
      else if (item.multiplicity > 1) repeatedExact.push(item);
      else simpleExact.push(item);
    }

    const rootHover = (m, kind) =>
      `<b>${kind}</b><br>${m.exactText ? `Exact: ${m.exactText}<br>` : ""}(${Number(m.x).toFixed(4)}, 0)<br>Multiplicity: ${m.multiplicity}<extra></extra>`;

    const exactTrace = {
      x: simpleExact.map((m) => m.x),
      y: simpleExact.map((m) => m.y),
      mode: "markers+text",
      type: "scatter",
      text: simpleExact.map((m) => (m.exactText && m.exactText.length <= 6 ? m.exactText : m.x.toFixed(2))),
      textposition: "top center",
      textfont: { size: 9.5, color: "#0C4A6E" },
      marker: { size: 9, color: "#0284C7", symbol: "circle", line: { color: "#FFFFFF", width: 1.8 } },
      hovertemplate: simpleExact.map((m) => rootHover(m, "Exact Real Root")),
    };

    const repeatedTrace = {
      x: repeatedExact.map((m) => m.x),
      y: repeatedExact.map((m) => m.y),
      mode: "markers+text",
      type: "scatter",
      text: repeatedExact.map((m) => `${m.exactText || m.x.toFixed(2)} (×${m.multiplicity})`),
      textposition: "top center",
      textfont: { size: 9.5, color: "#0C4A6E" },
      marker: { size: 10, color: "#0C4A6E", symbol: "diamond", line: { color: "#FFFFFF", width: 1.8 } },
      hovertemplate: repeatedExact.map((m) => rootHover(m, "Repeated Root")),
    };

    const approxTrace = {
      x: numericOnly.map((m) => m.x),
      y: numericOnly.map((m) => m.y),
      mode: "markers+text",
      type: "scatter",
      text: numericOnly.map((m) => `≈ ${m.x.toFixed(3)}`),
      textposition: "top center",
      textfont: { size: 9.5, color: "#0EA5E9" },
      marker: { size: 9.5, color: "#F0F9FF", symbol: "circle", line: { color: "#0EA5E9", width: 2.2 } },
      hovertemplate: numericOnly.map((m) => rootHover(m, "Numerical Root")),
    };

    const tps = graphData.turning_point_markers || [];
    const maxTP = tps.filter((t) => t.kind === "local_maximum");
    const minTP = tps.filter((t) => t.kind === "local_minimum");

    const maxTrace = {
      x: maxTP.map((t) => t.x),
      y: maxTP.map((t) => t.y),
      mode: "markers",
      type: "scatter",
      marker: { size: 9, color: "#0369A1", symbol: "triangle-up", line: { color: "#FFFFFF", width: 1.4 } },
      hovertemplate: maxTP.map((t) => `<b>Local Maximum</b><br>(${Number(t.x).toFixed(3)}, ${Number(t.y).toFixed(3)})<extra></extra>`),
    };

    const minTrace = {
      x: minTP.map((t) => t.x),
      y: minTP.map((t) => t.y),
      mode: "markers",
      type: "scatter",
      marker: { size: 9, color: "#38BDF8", symbol: "triangle-down", line: { color: "#0C4A6E", width: 1.1 } },
      hovertemplate: minTP.map((t) => `<b>Local Minimum</b><br>(${Number(t.x).toFixed(3)}, ${Number(t.y).toFixed(3)})<extra></extra>`),
    };

    // Subtle dashed blue pair arcs linking real reciprocal root pairs (e.g. 1/3 ↔ 3, 1/2 ↔ 2)
    const shapes = [];
    const annotations = [];
    if (highlightReciprocalPairs && reciprocalPairs?.length) {
      const realPairs = reciprocalPairs.filter((p) => {
        if (!p.root_2) return false;
        const r1 = realRoots.find((r) => r.exact_text === p.root_1);
        const r2 = realRoots.find((r) => r.exact_text === p.root_2);
        return Boolean(r1 && r2 && Math.abs(r1.approx_real - r2.approx_real) > 1e-3);
      });

      const ySpan = defaultY[1] - defaultY[0];
      realPairs.forEach((pair, idx) => {
        const r1 = realRoots.find((r) => r.exact_text === pair.root_1);
        const r2 = realRoots.find((r) => r.exact_text === pair.root_2);
        const xLeft = Math.min(r1.approx_real, r2.approx_real);
        const xRight = Math.max(r1.approx_real, r2.approx_real);
        const yLevel = -(0.14 + idx * 0.16) * ySpan;
        const lineStroke = idx === 0 ? "#0C4A6E" : "#0EA5E9";

        shapes.push({
          type: "line",
          x0: xLeft,
          x1: xRight,
          y0: yLevel,
          y1: yLevel,
          line: { color: lineStroke, width: 1.25, dash: "dot" },
        });
        shapes.push({
          type: "line",
          x0: xLeft,
          x1: xLeft,
          y0: 0,
          y1: yLevel,
          line: { color: lineStroke, width: 1.0, dash: "dot" },
        });
        shapes.push({
          type: "line",
          x0: xRight,
          x1: xRight,
          y0: 0,
          y1: yLevel,
          line: { color: lineStroke, width: 1.0, dash: "dot" },
        });
        annotations.push({
          x: (xLeft + xRight) / 2,
          y: yLevel,
          yshift: -8,
          text: `${pair.root_1} · ${pair.root_2} = 1`,
          showarrow: false,
          font: { size: 9, color: lineStroke, family: "JetBrains Mono, monospace" },
          bgcolor: "rgba(255,255,255,0.88)",
        });
      });
    }

    plotlyRef.current.react(
      plotRef.current,
      [curveTrace, exactTrace, repeatedTrace, approxTrace, maxTrace, minTrace],
      buildLayout(defaultX, defaultY, showGrid, dragMode, shapes, annotations),
      { responsive: true, displayModeBar: false, scrollZoom: true }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plotlyReady, graphData, roots, accent, reciprocalPairs, highlightReciprocalPairs]);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current) return;
    plotlyRef.current.relayout(plotRef.current, {
      "xaxis.showgrid": showGrid,
      "yaxis.showgrid": showGrid,
      dragmode: dragMode,
    });
  }, [plotlyReady, showGrid, dragMode]);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current) return;
    const frame = requestAnimationFrame(() => {
      if (plotlyRef.current && plotRef.current) {
        plotlyRef.current.Plots.resize(plotRef.current);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [plotlyReady, heightClass]);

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

  const handleReset = () => {
    if (!plotlyRef.current || !plotRef.current) return;
    plotlyRef.current.relayout(plotRef.current, {
      "xaxis.range": defaultX,
      "yaxis.range": defaultY,
    });
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#BAE6FD] bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-[#F8FAFC] px-2.5 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={showGrid}
            onClick={() => setShowGrid((v) => !v)}
            title="Toggle gridlines"
            className={`inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[10.5px] font-medium transition-colors ${
              showGrid
                ? "border-[#BAE6FD] bg-[#F0F9FF] text-[#0C4A6E]"
                : "border-slate-200 bg-white text-slate-600 hover:bg-[#F0F9FF]"
            }`}
          >
            <Grid className="h-3 w-3" aria-hidden="true" />
            Grid
          </button>
          <button
            type="button"
            aria-pressed={dragMode === "zoom"}
            onClick={() => setDragMode((m) => (m === "pan" ? "zoom" : "pan"))}
            title="Switch Pan / Box Zoom"
            className={`inline-flex h-6 items-center gap-1 rounded border px-1.5 text-[10.5px] font-medium transition-colors ${
              dragMode === "pan"
                ? "border-slate-200 bg-white text-[#0C4A6E] hover:bg-[#F0F9FF]"
                : "border-[#7DD3FC] bg-[#BAE6FD] text-[#0C4A6E]"
            }`}
          >
            <Hand className="h-3 w-3" aria-hidden="true" />
            {dragMode === "pan" ? "Pan" : "Zoom"}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleZoom(0.68)}
            title="Zoom in"
            aria-label="Zoom in"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-[#0C4A6E] hover:border-[#BAE6FD] hover:bg-[#F0F9FF]"
          >
            <ZoomIn className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.45)}
            title="Zoom out"
            aria-label="Zoom out"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-[#0C4A6E] hover:border-[#BAE6FD] hover:bg-[#F0F9FF]"
          >
            <ZoomOut className="h-3 w-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="Reset graph view"
            aria-label="Reset graph view"
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 bg-white text-[#0C4A6E] hover:border-[#BAE6FD] hover:bg-[#F0F9FF]"
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="relative bg-white">
        <div ref={plotRef} className={`${heightClass} w-full`} />
        {!plotlyReady && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/80">
            <LoaderCircle className="h-4 w-4 animate-spin text-[#0284C7]" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}

function buildLayout(xRange, yRange, showGrid, dragMode, shapes, annotations) {
  return {
    margin: { t: 14, r: 14, b: 32, l: 42 },
    paper_bgcolor: "#ffffff",
    plot_bgcolor: "#ffffff",
    font: { family: "Inter, ui-sans-serif, system-ui, sans-serif", color: "#164E63" },
    showlegend: false,
    dragmode: dragMode,
    shapes,
    annotations,
    hoverlabel: {
      bgcolor: "#0C4A6E",
      bordercolor: "#0C4A6E",
      font: { family: "JetBrains Mono, ui-monospace, monospace", size: 10.5, color: "#F0F9FF" },
    },
    xaxis: {
      title: { text: "x", font: { size: 10.5, color: "#475569" }, standoff: 4 },
      range: xRange,
      showgrid: showGrid,
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.15,
      tickfont: { size: 9.5, color: "#64748B" },
    },
    yaxis: {
      title: { text: "P(x)", font: { size: 10.5, color: "#475569" }, standoff: 4 },
      range: yRange,
      showgrid: showGrid,
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.15,
      tickfont: { size: 9.5, color: "#64748B" },
    },
    hovermode: "closest",
  };
}
