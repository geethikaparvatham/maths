/**
 * Safe recursive-descent parser that converts tokenized equations directly into
 * exact-rational sparse polynomials (Map<power, Rational>). Never uses eval().
 */

import {
  ONE,
  ZERO,
  addRational,
  divRational,
  isInteger,
  isZero,
  mulRational,
  negRational,
  parseNumericLiteral,
  powRationalInt,
  subRational,
} from "./rational.js";
import { EquationParseError, tokenizeEquation } from "./tokenizer.js";

export const MAX_INPUT_LENGTH = 300;
export const MAX_SUPPORTED_DEGREE = 20;
const MAX_NESTING_DEPTH = 24;

function polyZero() {
  return new Map();
}

function polyConstant(rational) {
  const map = new Map();
  if (!isZero(rational)) {
    map.set(0, rational);
  }
  return map;
}

function polyVariable() {
  const map = new Map();
  map.set(1, ONE);
  return map;
}

function polyDegree(poly) {
  let deg = -1;
  for (const [power, coeff] of poly.entries()) {
    if (!isZero(coeff) && power > deg) {
      deg = power;
    }
  }
  return deg;
}

function polyNeg(poly) {
  const out = new Map();
  for (const [power, coeff] of poly.entries()) {
    if (!isZero(coeff)) out.set(power, negRational(coeff));
  }
  return out;
}

function polyAdd(a, b) {
  const out = new Map(a);
  for (const [power, coeff] of b.entries()) {
    const existing = out.get(power) || ZERO;
    const sum = addRational(existing, coeff);
    if (isZero(sum)) {
      out.delete(power);
    } else {
      out.set(power, sum);
    }
  }
  return out;
}

function polySub(a, b) {
  const out = new Map(a);
  for (const [power, coeff] of b.entries()) {
    const existing = out.get(power) || ZERO;
    const diff = subRational(existing, coeff);
    if (isZero(diff)) {
      out.delete(power);
    } else {
      out.set(power, diff);
    }
  }
  return out;
}

function polyMul(a, b, maxDegree) {
  if (a.size === 0 || b.size === 0) return polyZero();
  const degA = polyDegree(a);
  const degB = polyDegree(b);
  if (degA + degB > maxDegree) {
    throw new EquationParseError(
      `Polynomial degree ${degA + degB} exceeds the supported maximum of ${maxDegree}.`,
      {
        hint: `Enter a polynomial of degree ${maxDegree} or lower.`,
      }
    );
  }

  const out = new Map();
  for (const [pa, ca] of a.entries()) {
    for (const [pb, cb] of b.entries()) {
      const targetPower = pa + pb;
      const product = mulRational(ca, cb);
      const existing = out.get(targetPower) || ZERO;
      const sum = addRational(existing, product);
      if (isZero(sum)) {
        out.delete(targetPower);
      } else {
        out.set(targetPower, sum);
      }
    }
  }
  return out;
}

function polyScaleDiv(poly, divisorRational) {
  const out = new Map();
  for (const [power, coeff] of poly.entries()) {
    const scaled = divRational(coeff, divisorRational);
    if (!isZero(scaled)) out.set(power, scaled);
  }
  return out;
}

function polyPowInt(base, exponent, maxDegree) {
  if (exponent === 0) {
    return polyConstant(ONE);
  }
  const baseDeg = polyDegree(base);
  if (baseDeg > 0 && baseDeg * exponent > maxDegree) {
    throw new EquationParseError(
      `Polynomial degree ${baseDeg * exponent} exceeds the supported maximum of ${maxDegree}.`,
      {
        hint: `Enter a polynomial of degree ${maxDegree} or lower.`,
      }
    );
  }
  if (baseDeg <= 0) {
    const c = base.get(0) || ZERO;
    return polyConstant(powRationalInt(c, exponent));
  }

  let result = polyConstant(ONE);
  let current = base;
  let remaining = exponent;
  while (remaining > 0) {
    if (remaining % 2 === 1) {
      result = polyMul(result, current, maxDegree);
    }
    remaining = Math.floor(remaining / 2);
    if (remaining > 0) {
      current = polyMul(current, current, maxDegree);
    }
  }
  return result;
}

/**
 * Parses a raw equation string into exact sparse polynomial coefficients
 * representing LHS - RHS = 0.
 */
export function parsePolynomialEquation(rawInput, options = {}) {
  const maxDegree = options.maxDegree ?? MAX_SUPPORTED_DEGREE;
  const maxLength = options.maxInputLength ?? MAX_INPUT_LENGTH;

  if (typeof rawInput !== "string" || !rawInput.trim()) {
    throw new EquationParseError("Enter a polynomial equation first.", {
      hint: "Example: x^4 - 5x^2 + 4 = 0",
    });
  }

  const trimmed = rawInput.trim();
  if (trimmed.length > maxLength) {
    throw new EquationParseError(
      `Input exceeds the maximum allowed length of ${maxLength} characters.`,
      {
        hint: "Shorten the equation or simplify repeated terms.",
      }
    );
  }

  const { tokens } = tokenizeEquation(trimmed);

  // Split around '=' at most once.
  const equalsPositions = [];
  tokens.forEach((tok, idx) => {
    if (tok.type === "EQUALS") equalsPositions.push(idx);
  });

  if (equalsPositions.length > 1) {
    const secondEq = tokens[equalsPositions[1]];
    throw new EquationParseError(
      `Multiple '=' signs found near position ${secondEq.pos + 1}.`,
      {
        position: secondEq.pos,
        hint: "Use at most one '=' sign (e.g., x^4 - 5x^2 + 4 = 0).",
      }
    );
  }

  const hasEquals = equalsPositions.length === 1;
  const leftTokens = hasEquals
    ? tokens.slice(0, equalsPositions[0]).concat({ type: "EOF", value: "", pos: tokens[equalsPositions[0]].pos })
    : tokens;
  const rightTokens = hasEquals
    ? tokens.slice(equalsPositions[0] + 1)
    : null;

  if (hasEquals && leftTokens.length <= 1) {
    throw new EquationParseError("The left side of '=' is empty.", {
      position: 0,
      hint: "Place a polynomial expression before '=', such as x^4 - 5x^2 + 4 = 0.",
    });
  }

  if (hasEquals && (!rightTokens || rightTokens.length <= 1)) {
    throw new EquationParseError("The right side of '=' is empty.", {
      position: tokens[equalsPositions[0]].pos,
      hint: "Complete the right side of the equation (usually '= 0').",
    });
  }

  const usedDecimalLiteral = tokens.some((tok) => tok.type === "NUMBER" && tok.isDecimal);
  const usedFractionSlash = tokens.some((tok) => tok.type === "SLASH");

  function parseSide(sideTokens) {
    let cursor = 0;
    let depth = 0;

    const peek = () => sideTokens[cursor];
    const consume = () => {
      const tok = sideTokens[cursor];
      cursor += 1;
      return tok;
    };

    const startsImplicitFactor = (tok) =>
      tok.type === "VARIABLE" || tok.type === "LPAREN" || tok.type === "NUMBER";

    function parseExpression() {
      let left = parseTerm();
      while (peek().type === "PLUS" || peek().type === "MINUS") {
        const op = consume();
        if (peek().type === "EOF" || peek().type === "RPAREN") {
          throw new EquationParseError(
            `Incomplete expression after '${op.value}' at position ${op.pos + 1}.`,
            {
              position: op.pos,
              hint: "Add a term after the operator or remove the trailing sign.",
            }
          );
        }
        if (peek().type === "PLUS" || peek().type === "MINUS") {
          throw new EquationParseError(
            `Unexpected consecutive operator '${op.value}${peek().value}' near position ${op.pos + 1}.`,
            {
              position: peek().pos,
              hint: "Simplify double signs or wrap negative values in parentheses, e.g., x^2 + (-1).",
            }
          );
        }
        const right = parseTerm();
        left = op.type === "PLUS" ? polyAdd(left, right) : polySub(left, right);
      }
      return left;
    }

    function parseTerm() {
      let left = parseUnary();

      while (true) {
        const next = peek();
        if (next.type === "STAR") {
          const op = consume();
          if (peek().type === "EOF" || peek().type === "RPAREN") {
            throw new EquationParseError(
              `Missing factor after '*' at position ${op.pos + 1}.`,
              {
                position: op.pos,
                hint: "Provide a number, variable, or parenthesized expression after '*'.",
              }
            );
          }
          const right = parseUnary();
          left = polyMul(left, right, maxDegree);
        } else if (next.type === "SLASH") {
          const op = consume();
          if (peek().type === "EOF" || peek().type === "RPAREN") {
            throw new EquationParseError(
              `Missing denominator after '/' at position ${op.pos + 1}.`,
              {
                position: op.pos,
                hint: "Provide a non-zero constant denominator (e.g., 1/2 or x^2/4).",
              }
            );
          }
          const denomPoly = parseUnary();
          const denomDeg = polyDegree(denomPoly);
          if (denomDeg > 0) {
            throw new EquationParseError(
              `Variable denominators containing 'x' are not supported near position ${op.pos + 1}.`,
              {
                position: op.pos,
                hint: "Multiply through by the highest power of x (or use numeric fractions like 1/2 or 3/4) to enter standard polynomial form.",
              }
            );
          }
          const denomCoeff = denomPoly.get(0) || ZERO;
          if (isZero(denomCoeff)) {
            throw new EquationParseError(
              `Division by zero near position ${op.pos + 1}.`,
              {
                position: op.pos,
                hint: "Use a non-zero number in the denominator.",
              }
            );
          }
          try {
            left = polyScaleDiv(left, denomCoeff);
          } catch (err) {
            throw new EquationParseError(err.message, { position: op.pos });
          }
        } else if (startsImplicitFactor(next)) {
          // Disallow ambiguous adjacent numbers like "2 3"
          const prev = sideTokens[cursor - 1];
          if (next.type === "NUMBER" && prev && prev.type === "NUMBER") {
            throw new EquationParseError(
              `Unexpected adjacent number '${next.value}' at position ${next.pos + 1}.`,
              {
                position: next.pos,
                hint: "Add an operator (+, -, *, /) between consecutive numbers.",
              }
            );
          }
          const right = parsePower();
          left = polyMul(left, right, maxDegree);
        } else {
          break;
        }
      }

      return left;
    }

    function parseUnary() {
      const tok = peek();
      if (tok.type === "PLUS" || tok.type === "MINUS") {
        consume();
        if (peek().type === "PLUS" || peek().type === "MINUS") {
          throw new EquationParseError(
            `Unexpected consecutive operator '${tok.value}${peek().value}' near position ${tok.pos + 1}.`,
            {
              position: peek().pos,
              hint: "Simplify double signs (e.g., use '-' instead of '+-', or wrap negatives in parentheses).",
            }
          );
        }
        if (peek().type === "EOF" || peek().type === "RPAREN") {
          throw new EquationParseError(
            `Missing term after '${tok.value}' at position ${tok.pos + 1}.`,
            {
              position: tok.pos,
              hint: "Add a number, variable, or expression after the sign.",
            }
          );
        }
        const operand = parseUnary();
        return tok.type === "MINUS" ? polyNeg(operand) : operand;
      }
      return parsePower();
    }

    function parsePower() {
      const base = parsePrimary();
      if (peek().type === "CARET") {
        const op = consume();
        if (peek().type === "EOF" || peek().type === "RPAREN") {
          throw new EquationParseError(
            `Missing exponent after '^' at position ${op.pos + 1}.`,
            {
              position: op.pos,
              hint: "Provide a non-negative integer exponent (e.g., x^4).",
            }
          );
        }
        const expPoly = parseUnary();
        const expDeg = polyDegree(expPoly);
        if (expDeg > 0) {
          throw new EquationParseError(
            `Variable exponents are not supported near position ${op.pos + 1}.`,
            {
              position: op.pos,
              hint: "Polynomial equations must have non-negative integer exponents.",
            }
          );
        }
        const expVal = expPoly.get(0) || ZERO;
        if (!isInteger(expVal)) {
          throw new EquationParseError(
            `Non-integer exponents are not supported near position ${op.pos + 1}.`,
            {
              position: op.pos,
              hint: "Polynomial exponents must be whole numbers (0, 1, 2, ...).",
            }
          );
        }
        if (expVal.num < 0n) {
          throw new EquationParseError(
            `Negative exponents (^${expVal.num.toString()}) are not supported in standard polynomial form.`,
            {
              position: op.pos,
              hint: "Multiply the equation through by a power of x so all exponents are non-negative integers.",
            }
          );
        }
        const numericExp = Number(expVal.num);
        if (!Number.isSafeInteger(numericExp)) {
          throw new EquationParseError(
            `Exponent exceeds the supported maximum of ${maxDegree}.`,
            { position: op.pos }
          );
        }
        // Check degree overflow only when base has variable x; constant powers stay bounded
        if (polyDegree(base) <= 0 && numericExp > 20) {
          throw new EquationParseError(
            "Constant exponent exceeds the supported limit of 20.",
            { position: op.pos }
          );
        }
        try {
          return polyPowInt(base, numericExp, maxDegree);
        } catch (err) {
          if (err instanceof EquationParseError) throw err;
          throw new EquationParseError(err.message, { position: op.pos });
        }
      }
      return base;
    }

    function parsePrimary() {
      const tok = peek();

      if (tok.type === "NUMBER") {
        consume();
        try {
          return polyConstant(parseNumericLiteral(tok.value));
        } catch (err) {
          throw new EquationParseError(err.message, { position: tok.pos });
        }
      }

      if (tok.type === "VARIABLE") {
        consume();
        return polyVariable();
      }

      if (tok.type === "LPAREN") {
        const openTok = consume();
        depth += 1;
        if (depth > MAX_NESTING_DEPTH) {
          throw new EquationParseError(
            "Parentheses nesting is too deep.",
            {
              position: openTok.pos,
              hint: "Simplify nested parentheses before submitting.",
            }
          );
        }
        if (peek().type === "RPAREN") {
          throw new EquationParseError(
            `Empty parentheses '()' at position ${openTok.pos + 1}.`,
            {
              position: openTok.pos,
              hint: "Place a term inside parentheses or remove them.",
            }
          );
        }
        const value = parseExpression();
        if (peek().type !== "RPAREN") {
          throw new EquationParseError(
            `Unclosed parenthesis '(' starting at position ${openTok.pos + 1}.`,
            {
              position: openTok.pos,
              hint: "Add a matching ')' to close the group.",
            }
          );
        }
        consume();
        depth -= 1;
        return value;
      }

      if (tok.type === "RPAREN") {
        throw new EquationParseError(
          `Unmatched closing parenthesis ')' at position ${tok.pos + 1}.`,
          {
            position: tok.pos,
            hint: "Remove the extra ')' or add a matching '('.",
          }
        );
      }

      if (tok.type === "CARET") {
        throw new EquationParseError(
          `Unexpected '^' at position ${tok.pos + 1}.`,
          {
            position: tok.pos,
            hint: "Place a variable or number before '^' (e.g., x^4).",
          }
        );
      }

      if (tok.type === "STAR" || tok.type === "SLASH") {
        throw new EquationParseError(
          `Unexpected operator '${tok.value}' at position ${tok.pos + 1}.`,
          {
            position: tok.pos,
            hint: "Provide a number or variable before '*' or '/'.",
          }
        );
      }

      throw new EquationParseError(
        `Unexpected end of expression at position ${tok.pos + 1}.`,
        {
          position: tok.pos,
          hint: "Check for missing terms or operators.",
        }
      );
    }

    const result = parseExpression();
    const leftover = peek();
    if (leftover.type !== "EOF") {
      if (leftover.type === "RPAREN") {
        throw new EquationParseError(
          `Unmatched closing parenthesis ')' at position ${leftover.pos + 1}.`,
          {
            position: leftover.pos,
            hint: "Remove the extra ')' or add a matching '('.",
          }
        );
      }
      throw new EquationParseError(
        `Unexpected token '${leftover.value}' at position ${leftover.pos + 1}.`,
        {
          position: leftover.pos,
          hint: "Check syntax around this character.",
        }
      );
    }
    return result;
  }

  const lhsPoly = parseSide(leftTokens);
  const rhsPoly = hasEquals ? parseSide(rightTokens) : polyZero();
  const rhsIsZero = !hasEquals || rhsPoly.size === 0;
  const combined = hasEquals ? polySub(lhsPoly, rhsPoly) : lhsPoly;
  const degree = polyDegree(combined);

  if (degree < 0) {
    throw new EquationParseError(
      "The equation simplifies to 0 = 0 (an identity with no variable terms).",
      {
        hint: "Enter a non-trivial polynomial equation in x (degree ≥ 1).",
      }
    );
  }

  if (degree === 0) {
    throw new EquationParseError(
      hasEquals
        ? "No variable x terms remain after simplification."
        : "Include the variable x with degree at least 1.",
      {
        hint: "Example: x^4 - 5x^2 + 4 = 0",
      }
    );
  }

  if (degree > maxDegree) {
    throw new EquationParseError(
      `Polynomial degree ${degree} exceeds the supported maximum of ${maxDegree}.`,
      {
        hint: `Enter a polynomial of degree ${maxDegree} or lower.`,
      }
    );
  }

  return {
    rawInput: trimmed,
    polynomial: combined,
    degree,
    hasEquals,
    rhsIsZero,
    inferredZeroRhs: !hasEquals,
    rearrangedFromRhs: hasEquals && !rhsIsZero,
    usedDecimalLiteral,
    usedFractionSlash,
  };
}
