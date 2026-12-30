/**
 * Formats parsed exact-rational polynomials into normalized human-readable
 * equations, unambiguous backend payloads, KaTeX LaTeX, and structural metadata.
 */

import {
  ZERO,
  absRational,
  formatRationalLatex,
  formatRationalPlain,
  isInteger,
  isNegative,
  isOne,
  rationalToNumber,
} from "./rational.js";
import {
  MAX_INPUT_LENGTH,
  MAX_SUPPORTED_DEGREE,
  parsePolynomialEquation,
} from "./polynomialParser.js";
import { EquationParseError } from "./tokenizer.js";

function formatPowerPlain(power) {
  if (power === 0) return "";
  if (power === 1) return "x";
  return `x^${power}`;
}

function formatPowerLatex(power) {
  if (power === 0) return "";
  if (power === 1) return "x";
  return `x^{${power}}`;
}

function formatPowerBackend(power) {
  if (power === 0) return "";
  if (power === 1) return "x";
  return `x**${power}`;
}

function formatTermBodyPlain(absCoeff, power) {
  if (power === 0) {
    return isInteger(absCoeff)
      ? absCoeff.num.toString()
      : formatRationalPlain(absCoeff);
  }
  const powerPart = formatPowerPlain(power);
  if (isOne(absCoeff)) return powerPart;
  if (isInteger(absCoeff)) return `${absCoeff.num.toString()}${powerPart}`;
  return `(${formatRationalPlain(absCoeff)})${powerPart}`;
}

function formatTermBodyBackend(absCoeff, power) {
  if (power === 0) {
    return isInteger(absCoeff)
      ? absCoeff.num.toString()
      : formatRationalPlain(absCoeff);
  }
  const powerPart = formatPowerBackend(power);
  if (isOne(absCoeff)) return powerPart;
  if (isInteger(absCoeff)) return `${absCoeff.num.toString()}*${powerPart}`;
  return `(${formatRationalPlain(absCoeff)})*${powerPart}`;
}

function formatTermBodyLatex(absCoeff, power) {
  if (power === 0) return formatRationalLatex(absCoeff);
  const powerPart = formatPowerLatex(power);
  if (isOne(absCoeff)) return powerPart;
  return `${formatRationalLatex(absCoeff)}${powerPart}`;
}

function assemblePolynomial(terms, formatter) {
  return terms
    .map((term, index) => {
      const negative = isNegative(term.coeff);
      const body = formatter(absRational(term.coeff), term.power);
      if (index === 0) {
        return negative ? `-${body}` : body;
      }
      return negative ? ` - ${body}` : ` + ${body}`;
    })
    .join("");
}

/**
 * Parses, validates, and normalizes an arbitrary polynomial equation string.
 * Returns { ok: true, data } or { ok: false, error }.
 */
export function parseAndNormalizeEquation(rawInput, options = {}) {
  try {
    const parsed = parsePolynomialEquation(rawInput, options);
    const {
      polynomial,
      degree,
      inferredZeroRhs,
      rearrangedFromRhs,
      usedDecimalLiteral,
      usedFractionSlash,
    } = parsed;

    const powersDesc = Array.from(polynomial.keys()).sort((a, b) => b - a);
    const terms = powersDesc.map((power) => {
      const coeff = polynomial.get(power);
      return {
        power,
        coeff,
        exactText: formatRationalPlain(coeff),
        numerator: coeff.num.toString(),
        denominator: coeff.den.toString(),
        decimal: rationalToNumber(coeff),
        isInteger: isInteger(coeff),
      };
    });

    const missingPowers = [];
    for (let p = degree - 1; p >= 0; p -= 1) {
      if (!polynomial.has(p)) {
        missingPowers.push(p);
      }
    }

    const denseCoefficients = [];
    for (let p = degree; p >= 0; p -= 1) {
      const c = polynomial.get(p) || ZERO;
      denseCoefficients.push(formatRationalPlain(c));
    }

    const hasFractionCoeff = terms.some((t) => !t.isInteger);
    const coefficientKinds = [];
    if (terms.some((t) => t.isInteger)) coefficientKinds.push("integer");
    if (usedDecimalLiteral) coefficientKinds.push("decimal");
    if (usedFractionSlash || (hasFractionCoeff && !usedDecimalLiteral)) {
      coefficientKinds.push("fractional");
    }

    const normalizedExpression = assemblePolynomial(terms, formatTermBodyPlain);
    const normalizedEquation = `${normalizedExpression} = 0`;
    const backendExpression = assemblePolynomial(terms, formatTermBodyBackend);
    const backendEquation = `${backendExpression} = 0`;
    const latex = `${assemblePolynomial(terms, formatTermBodyLatex)} = 0`;

    const leadingCoeff = polynomial.get(degree);
    const constantTerm = polynomial.get(0) || ZERO;

    const warnings = [];
    if (inferredZeroRhs) {
      warnings.push("No '= 0' provided; normalized as an equation equal to 0.");
    }
    if (rearrangedFromRhs) {
      warnings.push("Moved right-hand side terms to the left so the equation equals 0.");
    }
    if (usedDecimalLiteral && hasFractionCoeff) {
      warnings.push("Decimal coefficients converted to exact reduced fractions for lossless backend computation.");
    }

    const normalizedCompact = normalizedEquation.replace(/\s+/g, "");
    const rawCompact = parsed.rawInput.replace(/\s+/g, "");

    const backendPayload = {
      raw_input: parsed.rawInput,
      normalized_equation: normalizedEquation,
      sympy_expression: backendExpression,
      variable: "x",
      degree,
      coefficients: terms.map((t) => ({
        power: t.power,
        numerator: t.numerator,
        denominator: t.denominator,
        text: t.exactText,
      })),
      dense_coefficients: denseCoefficients,
    };

    return {
      ok: true,
      data: {
        rawInput: parsed.rawInput,
        normalizedExpression,
        normalizedEquation,
        backendExpression,
        backendEquation,
        latex,
        degree,
        terms,
        termCount: terms.length,
        missingPowers,
        denseCoefficients,
        leadingCoefficient: formatRationalPlain(leadingCoeff),
        constantTerm: formatRationalPlain(constantTerm),
        coefficientKinds,
        inferredZeroRhs,
        rearrangedFromRhs,
        wasNormalized: normalizedCompact !== rawCompact,
        warnings,
        backendPayload,
      },
    };
  } catch (err) {
    if (err instanceof EquationParseError) {
      return {
        ok: false,
        error: {
          message: err.message,
          position: err.position,
          hint: err.hint || "",
        },
      };
    }
    return {
      ok: false,
      error: {
        message: err?.message || "Invalid polynomial equation.",
        position: null,
        hint: "Check your syntax and try again.",
      },
    };
  }
}

export { EquationParseError, MAX_INPUT_LENGTH, MAX_SUPPORTED_DEGREE };
