/**
 * Strict tokenizer for polynomial equation input in a single variable (x).
 * Tracks exact source positions for clear, beginner-friendly error reporting.
 */

export class EquationParseError extends Error {
  constructor(message, { position = null, hint = "" } = {}) {
    super(message);
    this.name = "EquationParseError";
    this.position = position;
    this.hint = hint;
  }
}

const SUPERSCRIPT_MAP = {
  "⁰": "0",
  "¹": "1",
  "²": "2",
  "³": "3",
  "⁴": "4",
  "⁵": "5",
  "⁶": "6",
  "⁷": "7",
  "⁸": "8",
  "⁹": "9",
};

const KNOWN_UNSUPPORTED_FUNCTIONS = new Set([
  "sin",
  "cos",
  "tan",
  "cot",
  "sec",
  "csc",
  "asin",
  "acos",
  "atan",
  "sinh",
  "cosh",
  "tanh",
  "log",
  "ln",
  "exp",
  "sqrt",
  "cbrt",
  "abs",
  "floor",
  "ceil",
  "round",
  "mod",
  "max",
  "min",
]);

/**
 * Normalizes Unicode operator variants into ASCII while keeping position mapping intuitive.
 */
function preprocessUnicode(input) {
  let out = "";
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === "−" || ch === "–" || ch === "—") {
      out += "-";
    } else if (ch === "×" || ch === "·") {
      out += "*";
    } else if (ch === "÷") {
      out += "/";
    } else if (ch in SUPERSCRIPT_MAP) {
      let digits = SUPERSCRIPT_MAP[ch];
      while (i + 1 < input.length && input[i + 1] in SUPERSCRIPT_MAP) {
        i += 1;
        digits += SUPERSCRIPT_MAP[input[i]];
      }
      out += `^${digits}`;
    } else {
      out += ch;
    }
  }
  return out;
}

export function tokenizeEquation(rawInput) {
  const source = preprocessUnicode(rawInput);
  const tokens = [];
  let i = 0;

  while (i < source.length) {
    const ch = source[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Number literal (integer or decimal, including .5)
    if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(source[i + 1] || ""))) {
      const start = i;
      let hasDot = false;
      while (i < source.length) {
        const current = source[i];
        if (/[0-9]/.test(current)) {
          i += 1;
        } else if (current === ".") {
          if (hasDot) {
            throw new EquationParseError(
              `Invalid number format near position ${start + 1}: multiple decimal points.`,
              {
                position: i,
                hint: "Each decimal coefficient may contain only one decimal point (e.g., 2.5).",
              }
            );
          }
          hasDot = true;
          i += 1;
        } else {
          break;
        }
      }

      const rawNumber = source.slice(start, i);
      if (rawNumber.endsWith(".")) {
        throw new EquationParseError(
          `Incomplete decimal number '${rawNumber}' near position ${start + 1}.`,
          {
            position: i - 1,
            hint: "Add digits after the decimal point (e.g., 2.5) or remove the trailing dot.",
          }
        );
      }

      // Reject scientific notation cleanly for clarity or unexpected trailing dot
      tokens.push({
        type: "NUMBER",
        value: rawNumber,
        isDecimal: hasDot,
        pos: start,
      });
      continue;
    }

    if (ch === ".") {
      throw new EquationParseError(
        `Unexpected decimal point '.' at position ${i + 1}.`,
        {
          position: i,
          hint: "Write decimal coefficients with digits, such as 0.5 or .5.",
        }
      );
    }

    // Identifiers & variables
    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < source.length && /[a-zA-Z]/.test(source[i])) {
        i += 1;
      }
      const word = source.slice(start, i);
      const lower = word.toLowerCase();

      if (lower === "x") {
        // Detect student typos like x2 instead of x^2
        if (i < source.length && /[0-9]/.test(source[i])) {
          throw new EquationParseError(
            `Missing exponent operator in '${word}${source[i]}' near position ${start + 1}.`,
            {
              position: i,
              hint: `Use '^' for powers (e.g., x^${source[i]}) or place coefficients before x (e.g., ${source[i]}x).`,
            }
          );
        }
        tokens.push({ type: "VARIABLE", value: "x", pos: start });
        continue;
      }

      if (KNOWN_UNSUPPORTED_FUNCTIONS.has(lower)) {
        throw new EquationParseError(
          `Unsupported function '${word}' at position ${start + 1}.`,
          {
            position: start,
            hint: "Only polynomial equations in x are supported (no trig, log, exp, or root functions).",
          }
        );
      }

      if (lower === "e" || lower === "pi") {
        throw new EquationParseError(
          `Symbolic constant '${word}' is not supported at position ${start + 1}.`,
          {
            position: start,
            hint: "Use integer, decimal, or fractional coefficients (e.g., 2, 0.5, or 3/4).",
          }
        );
      }

      if (lower === "i") {
        throw new EquationParseError(
          `Imaginary unit '${word}' is not supported in input equations.`,
          {
            position: start,
            hint: "Enter real-coefficient polynomial equations in x (complex roots are still supported by the solver).",
          }
        );
      }

      if (word.length === 1) {
        throw new EquationParseError(
          `Unsupported variable '${word}' at position ${start + 1}.`,
          {
            position: start,
            hint: "Rewrite the equation using 'x' as the single variable.",
          }
        );
      }

      throw new EquationParseError(
        `Unrecognized token '${word}' at position ${start + 1}.`,
        {
          position: start,
          hint: "Enter a polynomial in x using numbers, +, -, *, /, ^, parentheses, and '='.",
        }
      );
    }

    // Power operator (** or ^)
    if (ch === "*") {
      if (source[i + 1] === "*") {
        tokens.push({ type: "CARET", value: "^", pos: i });
        i += 2;
      } else {
        tokens.push({ type: "STAR", value: "*", pos: i });
        i += 1;
      }
      continue;
    }

    if (ch === "+") {
      tokens.push({ type: "PLUS", value: "+", pos: i });
      i += 1;
      continue;
    }
    if (ch === "-") {
      tokens.push({ type: "MINUS", value: "-", pos: i });
      i += 1;
      continue;
    }
    if (ch === "/") {
      tokens.push({ type: "SLASH", value: "/", pos: i });
      i += 1;
      continue;
    }
    if (ch === "^") {
      tokens.push({ type: "CARET", value: "^", pos: i });
      i += 1;
      continue;
    }
    if (ch === "(") {
      tokens.push({ type: "LPAREN", value: "(", pos: i });
      i += 1;
      continue;
    }
    if (ch === ")") {
      tokens.push({ type: "RPAREN", value: ")", pos: i });
      i += 1;
      continue;
    }
    if (ch === "=") {
      tokens.push({ type: "EQUALS", value: "=", pos: i });
      i += 1;
      continue;
    }

    if (ch === "[" || ch === "]" || ch === "{" || ch === "}") {
      throw new EquationParseError(
        `Unsupported bracket '${ch}' at position ${i + 1}.`,
        {
          position: i,
          hint: "Use standard parentheses '(' and ')' for grouping.",
        }
      );
    }

    throw new EquationParseError(
      `Unsupported character '${ch}' at position ${i + 1}.`,
      {
        position: i,
        hint: "Allowed characters: digits, x, +, -, *, /, ^, parentheses, decimal point, and '='.",
      }
    );
  }

  tokens.push({ type: "EOF", value: "", pos: source.length });
  return { tokens, preprocessed: source };
}
