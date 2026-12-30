import { parseAndNormalizeEquation } from "./equationInput/index.js";

/**
 * Lightweight presentational LaTeX formatter for live in-progress typing preview
 * (handles partial expressions like "x^4 - " before full validation passes).
 *
 * Performs no symbolic solving and never uses eval().
 */
export function formatEquationLatex(rawInput) {
  if (!rawInput || !rawInput.trim()) {
    return "";
  }

  let expr = rawInput
    .trim()
    .replace(/[−–—]/g, "-")
    .replace(/[×·]/g, " \\cdot ")
    .replace(/÷/g, " / ")
    .replace(/\*\*/g, "^")
    .replace(/⁰/g, "^0")
    .replace(/¹/g, "^1")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4")
    .replace(/⁵/g, "^5")
    .replace(/⁶/g, "^6")
    .replace(/⁷/g, "^7")
    .replace(/⁸/g, "^8")
    .replace(/⁹/g, "^9")
    .replace(/\*/g, " \\cdot ");

  // Wrap parenthesized exponents like x^(n-1) -> x^{n-1}
  expr = expr.replace(/\^\(([^)]+)\)/g, "^{$1}");

  // Wrap simple integer or single-symbol exponents like x^4 -> x^{4}
  expr = expr.replace(/\^([0-9]+|[a-zA-Z])/g, "^{$1}");

  // Format numeric fractions like 3/4 as \frac{3}{4}
  expr = expr.replace(/(\d+)\s*\/\s*(\d+)/g, "\\frac{$1}{$2}");

  // Normalize spacing around binary operators
  expr = expr
    .replace(/\s*=\s*/g, " = ")
    .replace(/\s*\+\s*/g, " + ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return expr;
}

/**
 * Validates an equation using the full safe polynomial parser.
 * Returns { valid, message, hint, position, normalized }.
 */
export function validateEquationInput(rawInput) {
  const result = parseAndNormalizeEquation(rawInput);
  if (result.ok) {
    return {
      valid: true,
      message: "",
      hint: "",
      position: null,
      normalized: result.data,
    };
  }
  return {
    valid: false,
    message: result.error.message,
    hint: result.error.hint,
    position: result.error.position,
    normalized: null,
  };
}
