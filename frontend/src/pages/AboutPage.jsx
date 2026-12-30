import { ShieldCheck, Sigma, LineChart, Cpu } from "lucide-react";
import { Badge } from "../components/ui/Badge.jsx";
import { Card } from "../components/ui/Card.jsx";

/**
 * Concise, practical About page describing supported equations, solving methods,
 * verification tolerances, safety, and technology stack.
 */
export function AboutPage({ health }) {
  return (
    <div className="space-y-5">
      <Card
        title="About Smart Equation Solver & Graph Analyzer"
        subtitle="Built for fast, accurate, transparent polynomial solving and graph analysis."
        action={<Badge tone="primary">Full-Stack Application</Badge>}
      >
        <p className="text-sm leading-relaxed text-slate-700">
          Enter any supported polynomial equation in <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">x</code> and click <strong>SOLVE</strong>. Every answer, derivation step, derivative calculation, verification check, and plotted point is computed live by the Python FastAPI backend using SymPy, NumPy, and SciPy — never hardcoded or simulated.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title="Supported Equations" action={<Sigma className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />}>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• Linear, quadratic, cubic, quartic, and higher-degree polynomials (up to degree 20)</li>
            <li>• Reciprocal (<code className="font-mono">P(x) = xⁿP(1/x)</code>) and anti-reciprocal (<code className="font-mono">P(x) = −xⁿP(1/x)</code>) equations</li>
            <li>• Integer, decimal, and fractional coefficients (exact BigInt / SymPy Rationals)</li>
            <li>• Missing terms, repeated roots, real roots, and complex roots</li>
            <li>• Both <code className="font-mono">LHS = RHS</code> equations and standalone expressions</li>
          </ul>
        </Card>

        <Card title="Solving Methods" action={<Cpu className="h-4 w-4 text-[#101B35]" aria-hidden="true" />}>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• <strong>Factorization:</strong> exact rational factoring + biquadratic <code className="font-mono">u = x²</code> recognition</li>
            <li>• <strong>Substitution:</strong> <code className="font-mono">y = x + 1/x</code> reduction for reciprocal &amp; anti-reciprocal polynomials</li>
            <li>• <strong>Symmetry:</strong> equidistant term pairing and reciprocal root-pair analysis</li>
            <li>• <strong>Numerical:</strong> NumPy companion-matrix eigenvalues + SciPy <code className="font-mono">brentq</code> &amp; SymPy <code className="font-mono">nroots</code> polish</li>
          </ul>
        </Card>

        <Card title="Graph & Complex Plane Features" action={<LineChart className="h-4 w-4 text-[#2449C5]" aria-hidden="true" />}>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• Interactive Plotly.js curve <code className="font-mono">y = P(x)</code> with progressive drawing animation</li>
            <li>• Real root markers (simple, repeated, approximate) and turning-point markers</li>
            <li>• Automatic calculation of <code className="font-mono">P'(x)</code>, <code className="font-mono">P''(x)</code>, extrema, inflection points, intervals, symmetry, and end behaviour</li>
            <li>• Separate Argand plane (<code className="font-mono">Re(z)</code> vs <code className="font-mono">Im(z)</code>) with unit circle and conjugate pairs</li>
          </ul>
        </Card>

        <Card title="Safety & Verification" action={<ShieldCheck className="h-4 w-4 text-[#101B35]" aria-hidden="true" />}>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            <li>• Custom recursive-descent parsers on both frontend and backend — zero <code className="font-mono">eval()</code> or <code className="font-mono">exec()</code></li>
            <li>• Independent substitution checks every root against the original polynomial <code className="font-mono">P(r)</code></li>
            <li>• Exact symbolic zero checks distinguished cleanly from scaled numerical tolerances</li>
            <li>• Vieta’s product and reciprocal pairing checks run automatically</li>
          </ul>
        </Card>
      </div>

      <Card title="Technology Stack" padding="sm">
        <div className="flex flex-wrap gap-2">
          {[
            "React.js",
            "Vite",
            "Tailwind CSS",
            "Framer Motion",
            "Lucide React",
            "KaTeX",
            "Plotly.js",
            "Python FastAPI",
            health.data?.engines?.sympy ? `SymPy ${health.data.engines.sympy}` : "SymPy",
            health.data?.engines?.numpy ? `NumPy ${health.data.engines.numpy}` : "NumPy",
            health.data?.engines?.scipy ? `SciPy ${health.data.engines.scipy}` : "SciPy",
          ].map((tech) => (
            <Badge key={tech} tone="slate">{tech}</Badge>
          ))}
        </div>
      </Card>
    </div>
  );
}
