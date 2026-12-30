/**
 * Exact BigInt rational arithmetic (num / den with den > 0 and gcd = 1).
 * Avoids floating-point rounding drift when normalizing decimal and fractional
 * polynomial coefficients without executing any dynamic code.
 */

const MAX_DECIMAL_PLACES = 12;
const MAX_RATIONAL_DIGITS = 40;

export function absBigInt(value) {
  return value < 0n ? -value : value;
}

export function gcdBigInt(a, b) {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const temp = x % y;
    x = y;
    y = temp;
  }
  return x === 0n ? 1n : x;
}

export function makeRational(num, den = 1n) {
  if (den === 0n) {
    throw new Error("Division by zero is not allowed.");
  }
  if (num === 0n) {
    return { num: 0n, den: 1n };
  }
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = den * sign;
  const g = gcdBigInt(n, d);
  const reducedNum = n / g;
  const reducedDen = d / g;

  if (
    absBigInt(reducedNum).toString().length > MAX_RATIONAL_DIGITS ||
    reducedDen.toString().length > MAX_RATIONAL_DIGITS
  ) {
    throw new Error(
      "Coefficient magnitude or denominator precision exceeds the supported limit."
    );
  }

  return { num: reducedNum, den: reducedDen };
}

export const ZERO = { num: 0n, den: 1n };
export const ONE = { num: 1n, den: 1n };

export function isZero(r) {
  return r.num === 0n;
}

export function isOne(r) {
  return r.num === 1n && r.den === 1n;
}

export function isNegOne(r) {
  return r.num === -1n && r.den === 1n;
}

export function isNegative(r) {
  return r.num < 0n;
}

export function isInteger(r) {
  return r.den === 1n;
}

export function negRational(r) {
  return r.num === 0n ? ZERO : { num: -r.num, den: r.den };
}

export function absRational(r) {
  return r.num < 0n ? { num: -r.num, den: r.den } : r;
}

export function addRational(a, b) {
  return makeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subRational(a, b) {
  return makeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulRational(a, b) {
  if (a.num === 0n || b.num === 0n) return ZERO;
  return makeRational(a.num * b.num, a.den * b.den);
}

export function divRational(a, b) {
  if (b.num === 0n) {
    throw new Error("Division by zero is not allowed.");
  }
  if (a.num === 0n) return ZERO;
  return makeRational(a.num * b.den, a.den * b.num);
}

export function powRationalInt(base, exponent) {
  if (exponent === 0) return ONE;
  let result = ONE;
  let current = base;
  let exp = exponent;
  if (exp < 0) {
    if (base.num === 0n) {
      throw new Error("Division by zero in negative exponent.");
    }
    current = makeRational(base.den, base.num);
    exp = -exp;
  }
  for (let i = 0; i < exp; i += 1) {
    result = mulRational(result, current);
  }
  return result;
}

/**
 * Parses an unsigned decimal or integer literal string (e.g. "12", "0.5", ".25")
 * into an exact reduced rational number.
 */
export function parseNumericLiteral(raw) {
  const normalized = raw.startsWith(".") ? `0${raw}` : raw;
  const parts = normalized.split(".");
  if (parts.length === 1) {
    return makeRational(BigInt(parts[0]), 1n);
  }
  const [intPart, fracPart] = parts;
  if (fracPart.length > MAX_DECIMAL_PLACES) {
    throw new Error(
      `Decimal precision exceeds ${MAX_DECIMAL_PLACES} decimal places. Use a fraction instead.`
    );
  }
  const digits = `${intPart}${fracPart}`;
  const den = 10n ** BigInt(fracPart.length);
  return makeRational(BigInt(digits), den);
}

export function rationalToNumber(r) {
  const num = Number(r.num);
  const den = Number(r.den);
  return num / den;
}

export function formatRationalPlain(r) {
  if (r.den === 1n) return r.num.toString();
  return `${r.num.toString()}/${r.den.toString()}`;
}

export function formatRationalLatex(r) {
  if (r.den === 1n) return r.num.toString();
  const sign = r.num < 0n ? "-" : "";
  return `${sign}\\frac{${absBigInt(r.num).toString()}}{${r.den.toString()}}`;
}
