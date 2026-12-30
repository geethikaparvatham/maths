/**
 * Navigation, optional example presets, and configuration for the four
 * separate solving methods. Mathematical results are ALWAYS fetched live
 * from the FastAPI backend — never hardcoded here.
 */

export const NAVIGATION_ITEMS = [
  { id: "home", label: "Home", description: "Welcome" },
  { id: "solver", label: "Equation Solver", description: "Solve, verify & plot" },
  { id: "methods", label: "4 Solving Methods", description: "Separate methods & graphs" },
  { id: "graphs", label: "Graph Analysis", description: "Curves, extrema & intervals" },
  { id: "about", label: "About", description: "Overview & capabilities" },
];

export const FOUR_METHOD_CONFIGS = [
  {
    id: "factorization",
    badge: "Method 1",
    name: "Factorization Method",
    shortName: "Factorization",
    equation: "x^4 - 5x^2 + 4 = 0",
    accent: "primary",
    howItWorks:
      "Breaks the polynomial into simpler rational factors (including biquadratic u = x² form) and solves each factor using the zero-product property.",
    bestFor: "Linear, quadratic, cubic, and biquadratic polynomials with rational factors.",
    viewBounds: { xMin: -2.65, xMax: 2.65, yMin: -3.5, yMax: 5.5 },
  },
  {
    id: "substitution",
    badge: "Method 2",
    name: "Substitution Method",
    shortName: "Substitution",
    equation: "x^4 + 3x^3 + 3x + 1 = 0",
    accent: "navy",
    howItWorks:
      "Applies y = x + 1/x to reciprocal equations, halving the polynomial degree into a simpler equation R(y) = 0 before substituting back for x.",
    bestFor: "Reciprocal polynomials satisfying P(x) = xⁿ P(1/x).",
    viewBounds: { xMin: -3.85, xMax: 0.95, yMin: -18.5, yMax: 8.5 },
  },
  {
    id: "symmetrical",
    badge: "Method 3",
    name: "Symmetry-Based Method",
    shortName: "Symmetry-Based",
    equation: "6x^4 - 35x^3 + 62x^2 - 35x + 6 = 0",
    accent: "royal",
    howItWorks:
      "Uses symmetric coefficient structure (aₖ = aₙ₋ₖ) to reveal real reciprocal root pairs satisfying r · (1/r) = 1 and derive roots by pairing equidistant terms.",
    bestFor: "Reciprocal equations with symmetric coefficients and paired roots.",
    viewBounds: { xMin: 0.0, xMax: 3.4, yMin: -8.5, yMax: 8.5 },
  },
  {
    id: "numerical",
    badge: "Method 4",
    name: "Numerical Method",
    shortName: "Numerical",
    equation: "x^5 - x - 1 = 0",
    accent: "sky",
    howItWorks:
      "Computes approximate real and complex roots using NumPy companion-matrix eigenvalues, SymPy nroots, and SciPy brentq refinement with residual checks.",
    bestFor: "High-degree or irreducible polynomials without closed-form radical roots.",
    viewBounds: { xMin: -1.35, xMax: 1.65, yMin: -2.4, yMax: 2.9 },
  },
];

export const SAMPLE_EQUATIONS = [
  { id: "quadratic", label: "x² − 5x + 6 = 0", tag: "Quadratic", equation: "x^2 - 5x + 6 = 0" },
  { id: "cubic", label: "x³ − 6x² + 11x − 6 = 0", tag: "Cubic", equation: "x^3 - 6x^2 + 11x - 6 = 0" },
  { id: "biquadratic", label: "x⁴ − 5x² + 4 = 0", tag: "Factorization", equation: "x^4 - 5x^2 + 4 = 0" },
  { id: "recip-deg4", label: "x⁴ + 3x³ + 3x + 1 = 0", tag: "Substitution", equation: "x^4 + 3x^3 + 3x + 1 = 0" },
  { id: "recip-sym-pairs", label: "6x⁴ − 35x³ + 62x² − 35x + 6 = 0", tag: "Symmetry-Based", equation: "6x^4 - 35x^3 + 62x^2 - 35x + 6 = 0" },
  { id: "recip-deg6", label: "x⁶ − 7x³ + 1 = 0", tag: "Reciprocal · Deg 6", equation: "x^6 - 7x^3 + 1 = 0" },
  { id: "complex-unit", label: "x⁴ + 1 = 0", tag: "Complex Roots", equation: "x^4 + 1 = 0" },
  { id: "anti-repeated", label: "x⁴ − 2x³ + 2x − 1 = 0", tag: "Anti-Reciprocal", equation: "x^4 - 2x^3 + 2x - 1 = 0" },
  { id: "quintic-num", label: "x⁵ − x − 1 = 0", tag: "Numerical", equation: "x^5 - x - 1 = 0" },
];

export const EXAMPLE_EQUATIONS = SAMPLE_EQUATIONS.map((item) => ({
  ...item,
  label: `${item.label} (${item.tag})`,
}));
