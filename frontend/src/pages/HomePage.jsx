import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Calculator,
  GitBranch,
  Layers,
  LineChart,
  Sigma,
} from "lucide-react";
import { MathFormula } from "../components/MathFormula.jsx";

const DASHBOARD_CARDS = [
  {
    to: "/solver",
    icon: Calculator,
    title: "Equation Solver",
    description: "Enter any polynomial to solve, analyze, verify, and plot instantly.",
    formula: "a_n x^n + \\cdots + a_1 x + a_0 = 0",
  },
  {
    to: "/methods/factorization",
    icon: GitBranch,
    title: "Factorization Method",
    description: "Decompose polynomials into rational factors and solve each factor.",
    formula: "(x - 2)(x - 1)(x + 1)(x + 2) = 0",
  },
  {
    to: "/methods/substitution",
    icon: Sigma,
    title: "Substitution Method",
    description: "Halve reciprocal equation degree with the substitution y = x + 1/x.",
    formula: "y = x + \\tfrac{1}{x} \\;\\Rightarrow\\; R(y) = 0",
  },
  {
    to: "/methods/symmetrical",
    icon: Layers,
    title: "Symmetry-Based Method",
    description: "Exploit coefficient symmetry to identify paired reciprocal roots.",
    formula: "P(x) = x^n P\\!\\left(\\tfrac{1}{x}\\right)",
  },
  {
    to: "/methods/numerical",
    icon: Activity,
    title: "Numerical Method",
    description: "Compute high-precision approximate roots with residual verification.",
    formula: "|P(r)| < 10^{-12}",
  },
  {
    to: "/graphs",
    icon: LineChart,
    title: "Graph Analysis",
    description: "Inspect curves, roots, turning points, derivatives, and intervals.",
    formula: "P'(x) = 0,\\quad P''(x)",
  },
];

/**
 * EquationLab-inspired Home Dashboard featuring a navy-to-royal-blue gradient
 * hero banner and a balanced 3-column grid of clickable mathematical feature cards.
 */
export function HomePage() {
  return (
    <div className="space-y-6">
      {/* Dark navy to royal blue gradient hero banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#101B35] via-[#1A3168] to-[#2449C5] px-6 py-9 text-white shadow-[0_10px_30px_rgba(16,27,53,0.16)] sm:px-10 sm:py-11">
        {/* Subtle decorative mathematical grid lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "34px 34px",
          }}
        />

        <div className="relative max-w-2xl space-y-4">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-blue-100">
            Smart Equation Solver Workspace
          </span>

          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Welcome to Smart Solver
          </h2>

          <p className="max-w-xl text-sm leading-relaxed text-blue-100/90 sm:text-[15px]">
            Solve polynomial equations, explore four solving methods, analyse roots and visualize mathematical graphs interactively.
          </p>

          <div className="pt-2">
            <Link
              to="/solver"
              className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-5 text-xs font-semibold tracking-wide text-[#101B35] shadow-[0_4px_14px_rgba(16,27,53,0.22)] transition-all hover:bg-[#EEF3FF] hover:text-[#2449C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span>Open Equation Solver</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Balanced 3-column feature card grid */}
      <section aria-label="Mathematical modules">
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold tracking-tight text-[#172033]">
            Mathematical Modules
          </h3>
          <span className="text-xs text-[#64748B]">6 modules</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DASHBOARD_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="group flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(16,29,56,0.035),0_4px_12px_rgba(16,29,56,0.02)] transition-all duration-150 hover:border-[#C7D6F7] hover:shadow-[0_6px_20px_rgba(41,77,196,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3565E8]/35"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#EEF3FF] text-[#2449C5] transition-colors group-hover:bg-[#2449C5] group-hover:text-white">
                      <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-[#94A3B8] transition-all group-hover:translate-x-0.5 group-hover:text-[#2449C5]"
                      aria-hidden="true"
                    />
                  </div>

                  <h4 className="mt-4 text-[15px] font-semibold tracking-tight text-[#172033] group-hover:text-[#2449C5]">
                    {card.title}
                  </h4>

                  <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    {card.description}
                  </p>
                </div>

                <div className="mt-4 overflow-x-auto rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[#101B35]">
                  <MathFormula latex={card.formula} className="text-[11.5px]" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
