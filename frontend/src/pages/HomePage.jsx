import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Calculator } from "lucide-react";
import { MathFormula } from "../components/MathFormula.jsx";

const BG_EQUATIONS = [
  { latex: "P(x) = x^n P\\!\\left(\\tfrac{1}{x}\\right)", className: "left-[5%] top-[10%] -rotate-6 text-lg sm:text-2xl opacity-[0.52]" },
  { latex: "x^4 - 5x^2 + 4 = 0", className: "right-[6%] top-[12%] rotate-6 text-base sm:text-xl opacity-[0.48]" },
  { latex: "y = x + \\frac{1}{x}", className: "left-[8%] top-[36%] rotate-3 text-lg sm:text-2xl opacity-[0.46]" },
  { latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", className: "right-[5%] top-[38%] -rotate-3 text-base sm:text-xl opacity-[0.48]" },
  { latex: "x^2 + \\frac{1}{x^2} = y^2 - 2", className: "left-[4%] bottom-[26%] -rotate-3 text-base sm:text-xl opacity-[0.46]" },
  { latex: "P'(x) = 0", className: "right-[11%] bottom-[28%] rotate-6 text-lg sm:text-2xl opacity-[0.52]" },
  { latex: "\\sum_{k=0}^{n} a_k x^k = 0", className: "left-[12%] bottom-[10%] rotate-2 text-base sm:text-xl opacity-[0.46]" },
  { latex: "r \\cdot \\frac{1}{r} = 1", className: "right-[16%] bottom-[11%] -rotate-6 text-lg sm:text-2xl opacity-[0.52]" },
  { latex: "x^5 - x - 1 = 0", className: "left-[32%] top-[7%] rotate-3 text-sm sm:text-lg opacity-[0.42]" },
  { latex: "P''(x) > 0", className: "right-[30%] top-[8%] -rotate-3 text-sm sm:text-lg opacity-[0.42]" },
  { latex: "x^6 - 7x^3 + 1 = 0", className: "left-[34%] bottom-[8%] -rotate-2 text-sm sm:text-lg opacity-[0.42]" },
  { latex: "\\lim_{x \\to \\infty} P(x)", className: "right-[34%] bottom-[9%] rotate-3 text-sm sm:text-lg opacity-[0.42]" },
];

/**
 * Clean full-screen landing Home page featuring a subtle mathematical equation
 * watermark backdrop, brand icon, title, and Get Started button (Sky Blue theme).
 */
export function HomePage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-white px-5 py-12">
      {/* Subtle coordinate grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(2,132,199,0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(2,132,199,0.09) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* Soft decorative polynomial curve silhouette */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 500"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] w-full opacity-[0.36]"
      >
        <path
          d="M -20 420 C 160 120, 260 440, 420 260 C 560 95, 690 410, 860 200 C 980 55, 1080 280, 1220 90"
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.5"
        />
        <path
          d="M -20 340 C 190 470, 320 140, 520 320 C 700 470, 840 120, 1220 260"
          fill="none"
          stroke="#0C4A6E"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />
      </svg>

      {/* Scattered KaTeX mathematics equations */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden select-none">
        {BG_EQUATIONS.map((eq, idx) => (
          <div
            key={idx}
            className={`absolute whitespace-nowrap font-medium text-[#0C4A6E] ${eq.className}`}
          >
            <MathFormula latex={eq.latex} />
          </div>
        ))}
      </div>

      {/* Centered foreground title & Get Started button */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-2xl text-center"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0C4A6E] to-[#0284C7] text-white shadow-[0_10px_28px_rgba(2,132,199,0.28)]">
          <Calculator className="h-8 w-8" aria-hidden="true" />
        </div>

        <h1 className="mt-7 text-3xl font-bold tracking-tight text-[#0C4A6E] sm:text-5xl sm:leading-[1.15]">
          Smart Equation Solver &amp; Graph Analyzer
        </h1>

        <div className="mt-9">
          <Link
            to="/solver"
            className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0EA5E9] px-8 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(2,132,199,0.28)] transition-all hover:from-[#0369A1] hover:to-[#0284C7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]/50"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
