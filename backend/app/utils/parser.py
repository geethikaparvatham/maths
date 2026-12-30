"""Safe recursive-descent polynomial equation parser using exact SymPy Rationals.

Converts arbitrary polynomial equations in a single variable (x) into sparse
exact coefficient dictionaries without ever calling Python eval() or exec().
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import sympy as sp
from sympy import Rational

MAX_INPUT_LENGTH = 300
MAX_SUPPORTED_DEGREE = 20
MAX_NESTING_DEPTH = 24
MAX_DECIMAL_PLACES = 12
MAX_RATIONAL_DIGITS = 40

X_SYMBOL = sp.Symbol("x")

SUPERSCRIPT_MAP = {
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
}

UNSUPPORTED_FUNCTIONS = {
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
}


class EquationParseError(ValueError):
    """Raised when user input cannot be safely parsed as a polynomial in x."""

    def __init__(
        self,
        message: str,
        *,
        position: Optional[int] = None,
        hint: str = "",
    ) -> None:
        super().__init__(message)
        self.message = message
        self.position = position
        self.hint = hint


@dataclass(frozen=True)
class Token:
    kind: str
    value: str
    pos: int
    is_decimal: bool = False


@dataclass(frozen=True)
class ParsedEquation:
    raw_input: str
    coeffs: Dict[int, Rational]  # sparse power -> non-zero exact Rational
    degree: int
    expr: sp.Expr  # expanded SymPy expression in x
    poly: sp.Poly  # SymPy Poly over QQ (exact rationals)
    has_equals: bool
    inferred_zero_rhs: bool
    rearranged_from_rhs: bool
    warnings: Tuple[str, ...]


PolyMap = Dict[int, Rational]


def _check_rational_size(value: Rational, pos: Optional[int]) -> Rational:
    num_digits = len(str(abs(int(value.p))))
    den_digits = len(str(int(value.q)))
    if num_digits > MAX_RATIONAL_DIGITS or den_digits > MAX_RATIONAL_DIGITS:
        raise EquationParseError(
            "Coefficient magnitude or denominator precision exceeds the supported limit.",
            position=pos,
        )
    return value


def _poly_degree(poly: PolyMap) -> int:
    return max((p for p, c in poly.items() if c != 0), default=-1)


def _poly_const(val: Rational) -> PolyMap:
    return {0: val} if val != 0 else {}


def _poly_neg(poly: PolyMap) -> PolyMap:
    return {p: -c for p, c in poly.items() if c != 0}


def _poly_add(a: PolyMap, b: PolyMap) -> PolyMap:
    out = dict(a)
    for p, c in b.items():
        s = out.get(p, Rational(0)) + c
        if s == 0:
            out.pop(p, None)
        else:
            out[p] = _check_rational_size(s, None)
    return out


def _poly_sub(a: PolyMap, b: PolyMap) -> PolyMap:
    out = dict(a)
    for p, c in b.items():
        d = out.get(p, Rational(0)) - c
        if d == 0:
            out.pop(p, None)
        else:
            out[p] = _check_rational_size(d, None)
    return out


def _poly_mul(a: PolyMap, b: PolyMap, max_degree: int, pos: Optional[int]) -> PolyMap:
    if not a or not b:
        return {}
    deg_a = _poly_degree(a)
    deg_b = _poly_degree(b)
    if deg_a + deg_b > max_degree:
        raise EquationParseError(
            f"Polynomial degree {deg_a + deg_b} exceeds the supported maximum of {max_degree}.",
            position=pos,
            hint=f"Enter a polynomial of degree {max_degree} or lower.",
        )
    out: PolyMap = {}
    for pa, ca in a.items():
        for pb, cb in b.items():
            target = pa + pb
            s = out.get(target, Rational(0)) + ca * cb
            if s == 0:
                out.pop(target, None)
            else:
                out[target] = _check_rational_size(s, pos)
    return out


def _poly_div_scalar(poly: PolyMap, divisor: Rational, pos: Optional[int]) -> PolyMap:
    if divisor == 0:
        raise EquationParseError(
            "Division by zero is not allowed.",
            position=pos,
            hint="Use a non-zero number in the denominator.",
        )
    out: PolyMap = {}
    for p, c in poly.items():
        val = c / divisor
        if val != 0:
            out[p] = _check_rational_size(val, pos)
    return out


def _poly_pow(base: PolyMap, exp: int, max_degree: int, pos: Optional[int]) -> PolyMap:
    if exp == 0:
        return _poly_const(Rational(1))
    deg = _poly_degree(base)
    if deg > 0 and deg * exp > max_degree:
        raise EquationParseError(
            f"Polynomial degree {deg * exp} exceeds the supported maximum of {max_degree}.",
            position=pos,
            hint=f"Enter a polynomial of degree {max_degree} or lower.",
        )
    if deg <= 0:
        val = base.get(0, Rational(0))
        return _poly_const(_check_rational_size(val**exp, pos))

    result = _poly_const(Rational(1))
    current = base
    rem = exp
    while rem > 0:
        if rem % 2 == 1:
            result = _poly_mul(result, current, max_degree, pos)
        rem //= 2
        if rem > 0:
            current = _poly_mul(current, current, max_degree, pos)
    return result


def _parse_numeric_token(raw: str, pos: int) -> Rational:
    normalized = f"0{raw}" if raw.startswith(".") else raw
    if "." in normalized:
        int_part, frac_part = normalized.split(".", 1)
        if len(frac_part) > MAX_DECIMAL_PLACES:
            raise EquationParseError(
                f"Decimal precision exceeds {MAX_DECIMAL_PLACES} decimal places. Use a fraction instead.",
                position=pos,
            )
        digits = int(f"{int_part}{frac_part}")
        den = 10 ** len(frac_part)
        return _check_rational_size(Rational(digits, den), pos)
    return _check_rational_size(Rational(int(normalized), 1), pos)


def _preprocess_unicode(raw: str) -> str:
    parts: List[str] = []
    i = 0
    length = len(raw)
    while i < length:
        ch = raw[i]
        if ch in ("−", "–", "—"):
            parts.append("-")
        elif ch in ("×", "·"):
            parts.append("*")
        elif ch == "÷":
            parts.append("/")
        elif ch in SUPERSCRIPT_MAP:
            digits = [SUPERSCRIPT_MAP[ch]]
            while i + 1 < length and raw[i + 1] in SUPERSCRIPT_MAP:
                i += 1
                digits.append(SUPERSCRIPT_MAP[raw[i]])
            parts.append(f"^{''.join(digits)}")
        else:
            parts.append(ch)
        i += 1
    return "".join(parts)


def tokenize(raw_input: str) -> List[Token]:
    source = _preprocess_unicode(raw_input)
    tokens: List[Token] = []
    i = 0
    n = len(source)

    while i < n:
        ch = source[i]
        if ch.isspace():
            i += 1
            continue

        if ch.isdigit() or (ch == "." and i + 1 < n and source[i + 1].isdigit()):
            start = i
            has_dot = False
            while i < n:
                cur = source[i]
                if cur.isdigit():
                    i += 1
                elif cur == ".":
                    if has_dot:
                        raise EquationParseError(
                            f"Invalid number format near position {start + 1}: multiple decimal points.",
                            position=i,
                            hint="Each decimal coefficient may contain only one decimal point.",
                        )
                    has_dot = True
                    i += 1
                else:
                    break
            raw_num = source[start:i]
            if raw_num.endswith("."):
                raise EquationParseError(
                    f"Incomplete decimal number '{raw_num}' near position {start + 1}.",
                    position=i - 1,
                    hint="Add digits after the decimal point or remove the trailing dot.",
                )
            tokens.append(Token("NUMBER", raw_num, start, is_decimal=has_dot))
            continue

        if ch == ".":
            raise EquationParseError(
                f"Unexpected decimal point '.' at position {i + 1}.",
                position=i,
                hint="Write decimals with digits, such as 0.5 or .5.",
            )

        if ch.isalpha():
            start = i
            while i < n and source[i].isalpha():
                i += 1
            word = source[start:i]
            lower = word.lower()
            if lower == "x":
                if i < n and source[i].isdigit():
                    raise EquationParseError(
                        f"Missing exponent operator in '{word}{source[i]}' near position {start + 1}.",
                        position=i,
                        hint=f"Use '^' for powers (e.g., x^{source[i]}) or write coefficients before x (e.g., {source[i]}x).",
                    )
                tokens.append(Token("VARIABLE", "x", start))
                continue
            if lower in UNSUPPORTED_FUNCTIONS:
                raise EquationParseError(
                    f"Unsupported function '{word}' at position {start + 1}.",
                    position=start,
                    hint="Only polynomial equations in x are supported.",
                )
            if lower in ("e", "pi"):
                raise EquationParseError(
                    f"Symbolic constant '{word}' is not supported at position {start + 1}.",
                    position=start,
                    hint="Use integer, decimal, or fractional coefficients.",
                )
            if lower == "i":
                raise EquationParseError(
                    f"Imaginary unit '{word}' is not supported in input equations.",
                    position=start,
                    hint="Enter real-coefficient polynomial equations in x.",
                )
            if len(word) == 1:
                raise EquationParseError(
                    f"Unsupported variable '{word}' at position {start + 1}.",
                    position=start,
                    hint="Rewrite the equation using 'x' as the single variable.",
                )
            raise EquationParseError(
                f"Unrecognized token '{word}' at position {start + 1}.",
                position=start,
                hint="Enter a polynomial in x using numbers, +, -, *, /, ^, parentheses, and '='.",
            )

        if ch == "*":
            if i + 1 < n and source[i + 1] == "*":
                tokens.append(Token("CARET", "^", i))
                i += 2
            else:
                tokens.append(Token("STAR", "*", i))
                i += 1
            continue

        single_map = {
            "+": "PLUS",
            "-": "MINUS",
            "/": "SLASH",
            "^": "CARET",
            "(": "LPAREN",
            ")": "RPAREN",
            "=": "EQUALS",
        }
        if ch in single_map:
            tokens.append(Token(single_map[ch], ch, i))
            i += 1
            continue

        if ch in "[]{}":
            raise EquationParseError(
                f"Unsupported bracket '{ch}' at position {i + 1}.",
                position=i,
                hint="Use standard parentheses '(' and ')' for grouping.",
            )

        raise EquationParseError(
            f"Unsupported character '{ch}' at position {i + 1}.",
            position=i,
            hint="Allowed characters: digits, x, +, -, *, /, ^, parentheses, decimal point, and '='.",
        )

    tokens.append(Token("EOF", "", n))
    return tokens


def parse_polynomial_equation(
    raw_input: str,
    *,
    max_degree: int = MAX_SUPPORTED_DEGREE,
    max_length: int = MAX_INPUT_LENGTH,
) -> ParsedEquation:
    """Safely parse an equation string into exact SymPy polynomial objects."""
    if not isinstance(raw_input, str) or not raw_input.strip():
        raise EquationParseError(
            "Enter a polynomial equation first.",
            hint="Example: x^4 - 5x^2 + 4 = 0",
        )

    trimmed = raw_input.strip()
    if len(trimmed) > max_length:
        raise EquationParseError(
            f"Input exceeds the maximum allowed length of {max_length} characters.",
            hint="Shorten the equation or simplify repeated terms.",
        )

    tokens = tokenize(trimmed)
    eq_indices = [idx for idx, tok in enumerate(tokens) if tok.kind == "EQUALS"]
    if len(eq_indices) > 1:
        bad = tokens[eq_indices[1]]
        raise EquationParseError(
            f"Multiple '=' signs found near position {bad.pos + 1}.",
            position=bad.pos,
            hint="Use at most one '=' sign (e.g., x^4 - 5x^2 + 4 = 0).",
        )

    has_equals = len(eq_indices) == 1
    if has_equals:
        eq_idx = eq_indices[0]
        eq_tok = tokens[eq_idx]
        left_tokens = tokens[:eq_idx] + [Token("EOF", "", eq_tok.pos)]
        right_tokens = tokens[eq_idx + 1 :]
        if len(left_tokens) <= 1:
            raise EquationParseError(
                "The left side of '=' is empty.",
                position=0,
                hint="Place a polynomial expression before '='.",
            )
        if len(right_tokens) <= 1:
            raise EquationParseError(
                "The right side of '=' is empty.",
                position=eq_tok.pos,
                hint="Complete the right side of the equation (usually '= 0').",
            )
    else:
        left_tokens = tokens
        right_tokens = None

    def parse_side(side_tokens: List[Token]) -> PolyMap:
        cursor = 0
        depth = 0

        def peek() -> Token:
            return side_tokens[cursor]

        def consume() -> Token:
            nonlocal cursor
            tok = side_tokens[cursor]
            cursor += 1
            return tok

        def parse_expression() -> PolyMap:
            left = parse_term()
            while peek().kind in ("PLUS", "MINUS"):
                op = consume()
                if peek().kind in ("EOF", "RPAREN"):
                    raise EquationParseError(
                        f"Incomplete expression after '{op.value}' at position {op.pos + 1}.",
                        position=op.pos,
                        hint="Add a term after the operator or remove the trailing sign.",
                    )
                if peek().kind in ("PLUS", "MINUS"):
                    raise EquationParseError(
                        f"Unexpected consecutive operator '{op.value}{peek().value}' near position {op.pos + 1}.",
                        position=peek().pos,
                        hint="Simplify double signs or wrap negative values in parentheses.",
                    )
                right = parse_term()
                left = _poly_add(left, right) if op.kind == "PLUS" else _poly_sub(left, right)
            return left

        def parse_term() -> PolyMap:
            left = parse_unary()
            while True:
                nxt = peek()
                if nxt.kind == "STAR":
                    op = consume()
                    if peek().kind in ("EOF", "RPAREN"):
                        raise EquationParseError(
                            f"Missing factor after '*' at position {op.pos + 1}.",
                            position=op.pos,
                        )
                    right = parse_unary()
                    left = _poly_mul(left, right, max_degree, op.pos)
                elif nxt.kind == "SLASH":
                    op = consume()
                    if peek().kind in ("EOF", "RPAREN"):
                        raise EquationParseError(
                            f"Missing denominator after '/' at position {op.pos + 1}.",
                            position=op.pos,
                        )
                    denom = parse_unary()
                    if _poly_degree(denom) > 0:
                        raise EquationParseError(
                            f"Variable denominators containing 'x' are not supported near position {op.pos + 1}.",
                            position=op.pos,
                            hint="Multiply through by the highest power of x to submit a standard polynomial.",
                        )
                    left = _poly_div_scalar(left, denom.get(0, Rational(0)), op.pos)
                elif nxt.kind in ("VARIABLE", "LPAREN", "NUMBER"):
                    prev = side_tokens[cursor - 1]
                    if nxt.kind == "NUMBER" and prev.kind == "NUMBER":
                        raise EquationParseError(
                            f"Unexpected adjacent number '{nxt.value}' at position {nxt.pos + 1}.",
                            position=nxt.pos,
                            hint="Add an operator (+, -, *, /) between consecutive numbers.",
                        )
                    right = parse_power()
                    left = _poly_mul(left, right, max_degree, nxt.pos)
                else:
                    break
            return left

        def parse_unary() -> PolyMap:
            tok = peek()
            if tok.kind in ("PLUS", "MINUS"):
                consume()
                if peek().kind in ("PLUS", "MINUS"):
                    raise EquationParseError(
                        f"Unexpected consecutive operator '{tok.value}{peek().value}' near position {tok.pos + 1}.",
                        position=peek().pos,
                    )
                if peek().kind in ("EOF", "RPAREN"):
                    raise EquationParseError(
                        f"Missing term after '{tok.value}' at position {tok.pos + 1}.",
                        position=tok.pos,
                    )
                operand = parse_unary()
                return _poly_neg(operand) if tok.kind == "MINUS" else operand
            return parse_power()

        def parse_power() -> PolyMap:
            base = parse_primary()
            if peek().kind == "CARET":
                op = consume()
                if peek().kind in ("EOF", "RPAREN"):
                    raise EquationParseError(
                        f"Missing exponent after '^' at position {op.pos + 1}.",
                        position=op.pos,
                    )
                exp_poly = parse_unary()
                if _poly_degree(exp_poly) > 0:
                    raise EquationParseError(
                        f"Variable exponents are not supported near position {op.pos + 1}.",
                        position=op.pos,
                    )
                exp_val = exp_poly.get(0, Rational(0))
                if exp_val.q != 1:
                    raise EquationParseError(
                        f"Non-integer exponents are not supported near position {op.pos + 1}.",
                        position=op.pos,
                    )
                exp_int = int(exp_val.p)
                if exp_int < 0:
                    raise EquationParseError(
                        f"Negative exponents (^{exp_int}) are not supported in standard polynomial form.",
                        position=op.pos,
                        hint="Multiply the equation through by a power of x so all exponents are non-negative integers.",
                    )
                if _poly_degree(base) <= 0 and exp_int > 20:
                    raise EquationParseError(
                        "Constant exponent exceeds the supported limit of 20.",
                        position=op.pos,
                    )
                return _poly_pow(base, exp_int, max_degree, op.pos)
            return base

        def parse_primary() -> PolyMap:
            nonlocal depth
            tok = peek()
            if tok.kind == "NUMBER":
                consume()
                return _poly_const(_parse_numeric_token(tok.value, tok.pos))
            if tok.kind == "VARIABLE":
                consume()
                return {1: Rational(1)}
            if tok.kind == "LPAREN":
                open_tok = consume()
                depth += 1
                if depth > MAX_NESTING_DEPTH:
                    raise EquationParseError(
                        "Parentheses nesting is too deep.",
                        position=open_tok.pos,
                    )
                if peek().kind == "RPAREN":
                    raise EquationParseError(
                        f"Empty parentheses '()' at position {open_tok.pos + 1}.",
                        position=open_tok.pos,
                    )
                val = parse_expression()
                if peek().kind != "RPAREN":
                    raise EquationParseError(
                        f"Unclosed parenthesis '(' starting at position {open_tok.pos + 1}.",
                        position=open_tok.pos,
                    )
                consume()
                depth -= 1
                return val
            if tok.kind == "RPAREN":
                raise EquationParseError(
                    f"Unmatched closing parenthesis ')' at position {tok.pos + 1}.",
                    position=tok.pos,
                )
            raise EquationParseError(
                f"Unexpected token '{tok.value or 'end of input'}' at position {tok.pos + 1}.",
                position=tok.pos,
            )

        res = parse_expression()
        leftover = peek()
        if leftover.kind != "EOF":
            raise EquationParseError(
                f"Unexpected token '{leftover.value}' at position {leftover.pos + 1}.",
                position=leftover.pos,
            )
        return res

    lhs = parse_side(left_tokens)
    rhs = parse_side(right_tokens) if (has_equals and right_tokens is not None) else {}
    rhs_is_zero = (not has_equals) or (len(rhs) == 0)
    combined = _poly_sub(lhs, rhs) if has_equals else lhs
    degree = _poly_degree(combined)

    if degree < 0:
        raise EquationParseError(
            "The equation simplifies to 0 = 0 (an identity with no variable terms).",
            hint="Enter a non-trivial polynomial equation in x (degree ≥ 1).",
        )
    if degree == 0:
        raise EquationParseError(
            "No variable x terms remain after simplification."
            if has_equals
            else "Include the variable x with degree at least 1.",
            hint="Example: x^4 - 5x^2 + 4 = 0",
        )
    if degree > max_degree:
        raise EquationParseError(
            f"Polynomial degree {degree} exceeds the supported maximum of {max_degree}.",
            hint=f"Enter a polynomial of degree {max_degree} or lower.",
        )

    expr = sp.Integer(0)
    for power, coeff in sorted(combined.items(), key=lambda kv: kv[0], reverse=True):
        expr += coeff * (X_SYMBOL**power)
    expr = sp.expand(expr)
    poly = sp.Poly(expr, X_SYMBOL, domain="QQ")

    warnings: List[str] = []
    if not has_equals:
        warnings.append("No '= 0' provided; normalized as an equation equal to 0.")
    if has_equals and not rhs_is_zero:
        warnings.append("Moved right-hand side terms to the left so the equation equals 0.")
    if any(tok.kind == "NUMBER" and tok.is_decimal for tok in tokens) and any(
        c.q != 1 for c in combined.values()
    ):
        warnings.append("Decimal coefficients converted to exact rational fractions.")

    return ParsedEquation(
        raw_input=trimmed,
        coeffs=combined,
        degree=degree,
        expr=expr,
        poly=poly,
        has_equals=has_equals,
        inferred_zero_rhs=not has_equals,
        rearranged_from_rhs=has_equals and not rhs_is_zero,
        warnings=tuple(warnings),
    )


def format_rational_plain(value: Rational) -> str:
    return str(int(value.p)) if value.q == 1 else f"{int(value.p)}/{int(value.q)}"


def format_poly_plain(coeffs: Dict[int, Rational], var: str = "x") -> str:
    """Format a sparse polynomial dictionary cleanly in descending powers."""
    powers = sorted((p for p, c in coeffs.items() if c != 0), reverse=True)
    if not powers:
        return "0"
    parts: List[str] = []
    for idx, power in enumerate(powers):
        coeff = coeffs[power]
        neg = coeff < 0
        mag = abs(coeff)
        if power == 0:
            body = format_rational_plain(mag)
        else:
            pow_str = var if power == 1 else f"{var}^{power}"
            if mag == 1:
                body = pow_str
            elif mag.q == 1:
                body = f"{int(mag.p)}{pow_str}"
            else:
                body = f"({format_rational_plain(mag)}){pow_str}"
        if idx == 0:
            parts.append(f"-{body}" if neg else body)
        else:
            parts.append(f" - {body}" if neg else f" + {body}")
    return "".join(parts)


def format_expr_latex(expr: sp.Expr) -> str:
    """Render a SymPy expression cleanly as LaTeX."""
    return sp.latex(expr, order="lex")


def format_expr_plain(expr: sp.Expr) -> str:
    """Render a SymPy expression in readable algebraic text (using ^ for powers)."""
    return str(expr).replace("**", "^").replace("*", "")
