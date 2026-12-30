"""Independent verification engine substituting candidate roots back into P(x)."""

from __future__ import annotations

import ast
import re
from typing import List, Optional

import sympy as sp
from sympy import Rational

from app.utils.math_helpers import (
    RootRecord,
    compute_reciprocal_pairs,
    expr_to_complex,
    format_complex_plain,
    format_root_label,
    format_root_latex,
    is_complex_real,
)
from app.utils.parser import EquationParseError, ParsedEquation, X_SYMBOL

BASE_APPROX_TOL = 1e-8


def _eval_safe_ast(node: ast.AST) -> sp.Expr:
    """Safely evaluate a constant numeric/radical/complex AST into a SymPy expression."""
    if isinstance(node, ast.Expression):
        return _eval_safe_ast(node.body)
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
        if isinstance(node.value, int):
            return sp.Integer(node.value)
        return sp.Rational(str(node.value))
    if isinstance(node, ast.Name):
        if node.id in ("i", "I"):
            return sp.I
        raise EquationParseError(f"Unsupported symbol '{node.id}' in candidate root.")
    if isinstance(node, ast.UnaryOp):
        val = _eval_safe_ast(node.operand)
        if isinstance(node.op, ast.UAdd):
            return val
        if isinstance(node.op, ast.USub):
            return -val
        raise EquationParseError("Unsupported unary operator in candidate root.")
    if isinstance(node, ast.BinOp):
        left = _eval_safe_ast(node.left)
        right = _eval_safe_ast(node.right)
        if isinstance(node.op, ast.Add):
            return left + right
        if isinstance(node.op, ast.Sub):
            return left - right
        if isinstance(node.op, ast.Mult):
            return left * right
        if isinstance(node.op, ast.Div):
            if sp.simplify(right) == 0:
                raise EquationParseError("Division by zero in candidate root.")
            return left / right
        if isinstance(node.op, ast.Pow):
            # Guard huge exponents
            if right.is_number and abs(complex(right.evalf())) > 10:
                raise EquationParseError("Exponent too large in candidate root.")
            return left**right
        raise EquationParseError("Unsupported operator in candidate root.")
    if isinstance(node, ast.Call):
        if isinstance(node.func, ast.Name) and node.func.id == "sqrt" and len(node.args) == 1 and not node.keywords:
            return sp.sqrt(_eval_safe_ast(node.args[0]))
        raise EquationParseError("Only sqrt(...) is permitted in candidate roots.")
    raise EquationParseError("Invalid syntax in candidate root.")


def parse_candidate_root(raw_root: str) -> RootRecord:
    """Safely parse a user-supplied root string like '2 + sqrt(3)' or '-1/2 + 0.866i'."""
    if not isinstance(raw_root, str) or not raw_root.strip():
        raise EquationParseError("Empty candidate root value.")
    cleaned = raw_root.strip()
    if len(cleaned) > 120:
        raise EquationParseError("Candidate root string is too long.")

    cleaned = cleaned.replace("−", "-").replace("^", "**").replace("√", "sqrt")
    # Support implicit multiplication like '2i' or '3sqrt(2)'
    cleaned = re.sub(r"(\d)\s*([iI])(?![a-zA-Z])", r"\1*\2", cleaned)
    cleaned = re.sub(r"(\d)\s*(sqrt\s*\()", r"\1*\2", cleaned)

    try:
        tree = ast.parse(cleaned, mode="eval")
        sym_val = sp.simplify(_eval_safe_ast(tree))
        c_val = expr_to_complex(sym_val)
    except EquationParseError:
        raise
    except Exception as exc:
        raise EquationParseError(f"Could not parse candidate root '{raw_root}': {exc}") from exc

    is_exact = not bool(sym_val.has(sp.Float)) and "." not in raw_root
    return RootRecord(
        sympy_value=sym_val,
        complex_value=c_val,
        multiplicity=1,
        is_exact=is_exact,
        is_real=is_complex_real(c_val),
    )


def _scaled_tolerance(parsed: ParsedEquation, z: complex) -> float:
    scale = sum(float(abs(c)) * (abs(z) ** p) for p, c in parsed.coeffs.items())
    return BASE_APPROX_TOL * max(1.0, scale)


def verify_roots(
    parsed: ParsedEquation,
    roots: List[RootRecord],
    *,
    is_sym_poly: bool,
    identity_passed: Optional[bool],
) -> dict:
    """Substitute each root into original P(x), verify residuals, pairing, and Vieta product."""
    expr = parsed.expr
    n = parsed.degree
    lead = parsed.coeffs.get(n, Rational(1))
    const = parsed.coeffs.get(0, Rational(0))

    items: List[dict] = []
    verified_count = 0
    failed_count = 0

    for rec in roots:
        z = rec.complex_value
        tol = _scaled_tolerance(parsed, z)
        r_label = format_root_label(rec)
        r_latex = format_root_latex(rec)

        exact_zero: Optional[bool] = None
        if rec.is_exact and rec.sympy_value is not None:
            try:
                sub_expr = expr.subs(X_SYMBOL, rec.sympy_value)
                simp = sp.simplify(sub_expr)
                exact_zero = bool(simp == 0)
                res_complex = expr_to_complex(simp, precision=50)
            except Exception:
                res_complex = complex(expr.subs(X_SYMBOL, z).evalf(30))
        else:
            eval_val = expr.subs(X_SYMBOL, complex(z))
            res_complex = complex(eval_val.evalf(30))

        res_re = 0.0 if abs(res_complex.real) < 1e-15 else float(res_complex.real)
        res_im = 0.0 if abs(res_complex.imag) < 1e-15 else float(res_complex.imag)
        res_abs = float(abs(complex(res_re, res_im)))

        if exact_zero is True:
            status = "verified_exact"
            verified_count += 1
        elif res_abs <= tol:
            status = "verified_approx"
            verified_count += 1
        else:
            status = "failed"
            failed_count += 1

        sub_text = f"P({r_label}) = {format_complex_plain(complex(res_re, res_im), digits=6)}"
        sub_latex = f"P\\!\\left({r_latex}\\right)"

        items.append(
            {
                "root_text": r_label,
                "root_latex": r_latex,
                "multiplicity": rec.multiplicity,
                "is_exact": rec.is_exact,
                "substitution_text": sub_text,
                "substitution_latex": sub_latex,
                "residual_real": res_re,
                "residual_imag": res_im,
                "residual_abs": res_abs,
                "exact_zero": exact_zero,
                "tolerance": tol,
                "status": status,
            }
        )

    # Vieta's product check: prod(r_i) == (-1)^n * (a_0 / a_n)
    vieta_expected_rat = ((-1) ** n) * (const / lead)
    vieta_expected_num = complex(float(vieta_expected_rat), 0.0)
    vieta_actual_num = complex(1.0, 0.0)
    for rec in roots:
        vieta_actual_num *= rec.complex_value ** rec.multiplicity

    # Only compare full Vieta product if total root multiplicity equals degree
    total_mult = sum(r.multiplicity for r in roots)
    vieta_residual = float(abs(vieta_actual_num - vieta_expected_num))
    vieta_tol = 1e-6 * max(1.0, abs(vieta_expected_num))
    vieta_verified = (total_mult == n) and (vieta_residual <= vieta_tol)

    # Reciprocal pairing verification (only asserted for reciprocal / anti-reciprocal equations)
    pairing_verified: Optional[bool] = None
    if is_sym_poly:
        pairs = compute_reciprocal_pairs(roots, is_sym_poly=True)
        pairing_verified = all(p["relationship"] != "unpaired_root" for p in pairs)

    return {
        "all_verified": len(items) > 0 and failed_count == 0,
        "total_roots_checked": len(items),
        "verified_count": verified_count,
        "failed_count": failed_count,
        "identity_check_passed": identity_passed,
        "reciprocal_pairing_verified": pairing_verified,
        "vieta_product_expected": str(vieta_expected_rat),
        "vieta_product_actual": format_complex_plain(vieta_actual_num, digits=6),
        "vieta_residual": vieta_residual,
        "vieta_product_verified": vieta_verified,
        "items": items,
    }
