import { useEffect, useMemo, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Card } from "./ui/Card.jsx";
import { Badge } from "./ui/Badge.jsx";

/**
 * Separate Plotly.js Argand-plane (complex plane) visualization displaying
 * Re(z) vs Im(z), unit circle |z| = 1, complex conjugate pairs, and all roots
 * without ever misrepresenting complex roots as real x-axis crossings.
 */
export function ArgandPlaneGraph({ roots = [] }) {
  const plotRef = useRef(null);
  const plotlyRef = useRef(null);
  const [plotlyReady, setPlotlyReady] = useState(false);

  const complexRoots = useMemo(() => roots.filter((r) => !r.is_real), [roots]);
  const realRoots = useMemo(() => roots.filter((r) => r.is_real), [roots]);

  // Identify complex conjugate pairs (same real part, opposite imaginary part)
  const conjugatePairs = useMemo(() => {
    const used = new Set();
    const pairs = [];
    for (let i = 0; i < complexRoots.length; i += 1) {
      if (used.has(i)) continue;
      const a = complexRoots[i];
      let matchIdx = -1;
      for (let j = i + 1; j < complexRoots.length; j += 1) {
        if (used.has(j)) continue;
        const b = complexRoots[j];
        if (
          Math.abs(a.approx_real - b.approx_real) < 1e-4 &&
          Math.abs(a.approx_imag + b.approx_imag) < 1e-4
        ) {
          matchIdx = j;
          break;
        }
      }
      if (matchIdx !== -1) {
        used.add(i);
        used.add(matchIdx);
        pairs.push([a, complexRoots[matchIdx]]);
      }
    }
    return pairs;
  }, [complexRoots]);

  useEffect(() => {
    let active = true;
    const container = plotRef.current;

    import("plotly.js-dist-min").then((mod) => {
      if (!active || !container) return;
      const Plotly = mod.default || mod;
      plotlyRef.current = Plotly;

      Plotly.newPlot(
        container,
        [],
        buildArgandLayout(2.0),
        { responsive: true, displayModeBar: false, scrollZoom: true }
      ).then(() => {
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
  }, []);

  useEffect(() => {
    if (!plotlyReady || !plotlyRef.current || !plotRef.current) return;

    const maxMod = roots.length
      ? Math.max(1.5, ...roots.map((r) => Math.max(Math.abs(r.approx_real), Math.abs(r.approx_imag))))
      : 1.5;
    const bound = Math.ceil((maxMod + 0.5) * 2) / 2;

    // Unit circle |z| = 1 reference trace
    const theta = Array.from({ length: 129 }, (_, i) => (2 * Math.PI * i) / 128);
    const unitCircleTrace = {
      name: "|z| = 1",
      x: theta.map((t) => Math.cos(t)),
      y: theta.map((t) => Math.sin(t)),
      mode: "lines",
      type: "scatter",
      fill: "toself",
      fillcolor: "rgba(37, 99, 235, 0.04)",
      line: { color: "#7DD3FC", width: 1.15, dash: "dash" },
      hoverinfo: "skip",
    };

    // Conjugate pair connector lines
    const pairLineX = [];
    const pairLineY = [];
    for (const [a, b] of conjugatePairs) {
      pairLineX.push(a.approx_real, b.approx_real, null);
      pairLineY.push(a.approx_imag, b.approx_imag, null);
    }
    const conjugateLinesTrace = {
      name: "Conjugate pair",
      x: pairLineX,
      y: pairLineY,
      mode: "lines",
      type: "scatter",
      line: { color: "#0EA5E9", width: 1.2, dash: "dot" },
      hoverinfo: "skip",
    };

    const makeHover = (r, label) => {
      const exactLine = r.exact_text ? `Exact: ${r.exact_text}<br>` : "";
      const unitNote = r.is_unit_circle ? " (on unit circle)" : "";
      return (
        `<b>${label}</b><br>` +
        exactLine +
        `Re(z) = ${r.approx_real.toFixed(6)}<br>` +
        `Im(z) = ${r.approx_imag.toFixed(6)}<br>` +
        `|z| = ${r.modulus.toFixed(6)}${unitNote}<br>` +
        `Multiplicity: ${r.multiplicity}` +
        `<extra></extra>`
      );
    };

    const realTrace = {
      name: "Real roots",
      x: realRoots.map((r) => r.approx_real),
      y: realRoots.map(() => 0),
      mode: "markers",
      type: "scatter",
      marker: {
        size: 9,
        color: "#0C4A6E",
        symbol: realRoots.map((r) => (r.multiplicity > 1 ? "diamond" : "circle")),
        line: { color: "#ffffff", width: 1.8 },
      },
      hovertemplate: realRoots.map((r) => makeHover(r, "Real Root")),
    };

    const complexTrace = {
      name: "Complex roots",
      x: complexRoots.map((r) => r.approx_real),
      y: complexRoots.map((r) => r.approx_imag),
      mode: "markers",
      type: "scatter",
      marker: {
        size: 10,
        color: "#0284C7",
        symbol: "circle",
        line: { color: "#ffffff", width: 1.8 },
      },
      hovertemplate: complexRoots.map((r) => makeHover(r, "Complex Root")),
    };

    plotlyRef.current.react(
      plotRef.current,
      [unitCircleTrace, conjugateLinesTrace, realTrace, complexTrace],
      buildArgandLayout(bound),
      { responsive: true, displayModeBar: false, scrollZoom: true }
    );
  }, [plotlyReady, roots, realRoots, complexRoots, conjugatePairs]);

  return (
    <Card
      title="Argand Plane · Complex Roots"
      subtitle="Re(z) vs Im(z) with unit circle |z| = 1 reference"
      action={
        <Badge tone={complexRoots.length > 0 ? "blue" : "slate"}>
          {complexRoots.length > 0
            ? `${complexRoots.length} Complex`
            : roots.length > 0
              ? "All Real"
              : "Empty"}
        </Badge>
      }
      padding="none"
    >
      <div className="relative bg-white">
        <div ref={plotRef} className="h-[250px] w-full" />
        {!plotlyReady && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-white/80 text-xs text-slate-500">
            <LoaderCircle className="h-4 w-4 animate-spin text-[#0284C7]" aria-hidden="true" />
            <span>Initializing Argand plane…</span>
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-slate-100 bg-[#F8FAFC] px-4 py-2.5 text-[11px] text-slate-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0C4A6E]" />
            Real root (Im = 0)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284C7]" />
            Complex root
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 border-t border-dashed border-[#38BDF8]" />
            Unit circle |z| = 1
          </span>
        </div>

        {conjugatePairs.length > 0 && (
          <div className="space-y-1">
            <span className="font-semibold text-[#0C4A6E]">Conjugate pairs:</span>
            <div className="flex flex-wrap gap-1.5">
              {conjugatePairs.map(([a, b], idx) => (
                <span
                  key={idx}
                  className="rounded-md border border-[#BAE6FD] bg-[#F0F9FF] px-2 py-0.5 font-mono text-[10px] text-[#0C4A6E]"
                >
                  ({a.approx_real.toFixed(3)} ± {Math.abs(a.approx_imag).toFixed(3)}i)
                  {a.is_unit_circle ? " · |z|=1" : ""}
                </span>
              ))}
            </div>
          </div>
        )}

        {roots.length > 0 && complexRoots.length === 0 && (
          <p className="text-slate-500">
            All {realRoots.length} distinct root(s) lie on the real axis (Im(z) = 0).
          </p>
        )}
      </div>
    </Card>
  );
}

function buildArgandLayout(bound) {
  return {
    margin: { t: 18, r: 18, b: 40, l: 50 },
    paper_bgcolor: "#ffffff",
    plot_bgcolor: "#ffffff",
    font: { family: "Inter, ui-sans-serif, system-ui, sans-serif", color: "#164E63" },
    showlegend: false,
    hoverlabel: {
      bgcolor: "#0C4A6E",
      bordercolor: "#0C4A6E",
      font: { family: "JetBrains Mono, ui-monospace, monospace", size: 11, color: "#F0F9FF" },
    },
    xaxis: {
      title: { text: "Re(z)", font: { size: 11, color: "#475569" } },
      range: [-bound, bound],
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.25,
      tickfont: { size: 10.5, color: "#64748b" },
    },
    yaxis: {
      title: { text: "Im(z)", font: { size: 11, color: "#475569" } },
      range: [-bound, bound],
      scaleanchor: "x",
      scaleratio: 1,
      gridcolor: "#F0F9FF",
      zeroline: true,
      zerolinecolor: "#0C4A6E",
      zerolinewidth: 1.25,
      tickfont: { size: 10.5, color: "#64748b" },
    },
    hovermode: "closest",
  };
}
