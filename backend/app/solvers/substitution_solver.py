"""Method B: Substitution solver using y = x + 1/x for reciprocal and anti-reciprocal equations."""

from __future__ import annotations

import cmath
from typing import Dict, List

import sympy as sp
from sympy import Rational

from app.utils.math_helpers import (
    RootRecord,
    chebyshev_sum_in_y,
    expr_to_complex,
    format_root_label,
    is_complex_real,
    merge_root_records,
    root_record_to_dict,
    solve_univariate_poly,
)
from app.utils.parser import ParsedEquation, X_SYMBOL, format_expr_latex, format_expr_plain

Y_SYMBOL = sp.Symbol("y")


def solve_by_substitution(parsed: ParsedEquation, analysis: dict) -> dict:
    """Apply y = x + 1/x reduction when mathematically valid.

    Does NOT force substitution onto non-reciprocal equations.
    """
    sym = analysis["symmetry"]
    is_recip = sym["is_reciprocal"]
    is_anti = sym["is_anti_reciprocal"]
    n = parsed.degree
    expr = parsed.expr

    if not is_recip and not is_anti:
        return {
            "method": "substitution",
            "title": "Substitution Method (y = x + 1/x)",
            "applicable": False,
            "status_note": (
                "Substitution y = x + 1/x is NOT applicable because the equation "
                "is neither reciprocal nor anti-reciprocal."
            ),
            "steps": [
                {
                    "step_number": 1,
                    "title": "Check applicability of y = x + 1/x",
                    "explanation": (
                        "Symmetric pairing of xᵏ and x⁻ᵏ requires aₖ = aₙ₋ₖ or aₖ = -aₙ₋ₖ "
                        "for every index k. Use Factorization or Graphical methods instead."
                    ),
                    "latex": sym["identity_check_latex"],
                    "plain_text": "Violating pairs: " + "; ".join(sym["violating_pairs"][:4]),
                }
            ],
            "intermediate_results": {
                "applicable": False,
                "reason": "symmetry_violation",
                "violating_pairs": sym["violating_pairs"],
            },
            "roots": [],
        }

    steps: List[dict] = [
        {
            "step_number": 1,
            "title": "Verify symmetry condition",
            "explanation": sym["explanation"],
            "latex": sym["identity_check_latex"],
            "plain_text": sym["label"],
        }
    ]
    step_num = 2

    mandatory_records: List[RootRecord] = []
    reduced_x_expr = expr
    extracted_factor_expr = sp.Integer(1)

    if is_recip and n % 2 == 1:
        extracted_factor_expr = X_SYMBOL + 1
        q_expr, rem = sp.div(expr, extracted_factor_expr, domain="QQ")
        if rem != 0:
            raise RuntimeError("Unexpected non-zero remainder when dividing odd reciprocal polynomial by (x + 1).")
        reduced_x_expr = sp.expand(q_expr)
        mandatory_records.append(
            RootRecord(sp.Integer(-1), complex(-1.0, 0.0), 1, True, True)
        )
        steps.append(
            {
                "step_number": step_num,
                "title": "Extract mandatory factor (x + 1)",
                "explanation": "Odd-degree reciprocal polynomials always vanish at x = -1. Dividing out (x + 1) yields an even-degree reciprocal quotient Q(x).",
                "latex": f"P(x) = (x + 1)\\left({format_expr_latex(reduced_x_expr)}\\right) = 0",
                "plain_text": f"P(x) = (x + 1)({format_expr_plain(reduced_x_expr)}) = 0",
            }
        )
        step_num += 1
    elif is_anti and n % 2 == 1:
        extracted_factor_expr = X_SYMBOL - 1
        q_expr, rem = sp.div(expr, extracted_factor_expr, domain="QQ")
        if rem != 0:
            raise RuntimeError("Unexpected non-zero remainder when dividing odd anti-reciprocal polynomial by (x - 1).")
        reduced_x_expr = sp.expand(q_expr)
        mandatory_records.append(
            RootRecord(sp.Integer(1), complex(1.0, 0.0), 1, True, True)
        )
        steps.append(
            {
                "step_number": step_num,
                "title": "Extract mandatory factor (x - 1)",
                "explanation": "Odd-degree anti-reciprocal polynomials always vanish at x = 1. Dividing out (x - 1) leaves an even-degree reciprocal quotient Q(x).",
                "latex": f"P(x) = (x - 1)\\left({format_expr_latex(reduced_x_expr)}\\right) = 0",
                "plain_text": f"P(x) = (x - 1)({format_expr_plain(reduced_x_expr)}) = 0",
            }
        )
        step_num += 1
    elif is_anti and n % 2 == 0:
        extracted_factor_expr = X_SYMBOL**2 - 1
        q_expr, rem = sp.div(expr, extracted_factor_expr, domain="QQ")
        if rem != 0:
            raise RuntimeError("Unexpected non-zero remainder when dividing even anti-reciprocal polynomial by (x^2 - 1).")
        reduced_x_expr = sp.expand(q_expr)
        mandatory_records.append(
            RootRecord(sp.Integer(-1), complex(-1.0, 0.0), 1, True, True)
        )
        mandatory_records.append(
            RootRecord(sp.Integer(1), complex(1.0, 0.0), 1, True, True)
        )
        steps.append(
            {
                "step_number": step_num,
                "title": "Extract mandatory factor (x² - 1) = (x - 1)(x + 1)",
                "explanation": "Even-degree anti-reciprocal polynomials satisfy P(1) = P(-1) = 0. Dividing out (x² - 1) produces an even-degree reciprocal quotient Q(x).",
                "latex": f"P(x) = (x - 1)(x + 1)\\left({format_expr_latex(reduced_x_expr)}\\right) = 0",
                "plain_text": f"P(x) = (x^2 - 1)({format_expr_plain(reduced_x_expr)}) = 0",
            }
        )
        step_num += 1

    q_poly = sp.Poly(reduced_x_expr, X_SYMBOL, domain="QQ")
    q_deg = q_poly.degree()

    # Edge case: degree 0 quotient after extracting mandatory factor(s) (e.g., x - 1 = 0, x^2 - 1 = 0)
    if q_deg == 0:
        merged = merge_root_records(mandatory_records)
        steps.append(
            {
                "step_number": step_num,
                "title": "Quotient is constant — complete!",
                "explanation": "All roots were obtained directly from mandatory reciprocal factors; no y = x + 1/x step is needed.",
                "latex": f"x \\in \\{{{', '.join(format_root_label(r) for r in merged)}\\}}",
                "plain_text": ", ".join(format_root_label(r) for r in merged),
            }
        )
        return {
            "method": "substitution",
            "title": "Substitution Method (y = x + 1/x)",
            "applicable": True,
            "status_note": "Solved directly by extracting mandatory reciprocal factor(s).",
            "steps": steps,
            "intermediate_results": {
                "extracted_factor": format_expr_plain(extracted_factor_expr),
                "quotient_degree": 0,
            },
            "roots": [root_record_to_dict(r) for r in merged],
        }

    # Build even-degree reciprocal quotient dictionary Q(x) of degree 2m
    m = q_deg // 2
    q_coeffs: Dict[int, Rational] = {
        p[0]: Rational(c) for p, c in q_poly.terms()
    }

    # Divide by x^m and pair equidistant terms
    laurent_latex_parts: List[str] = []
    laurent_plain_parts: List[str] = []
    r_y_expr = sp.Integer(0)

    for k in range(m, 0, -1):
        coeff_k = q_coeffs.get(m + k, Rational(0))
        if coeff_k == 0:
            continue
        r_y_expr += coeff_k * chebyshev_sum_in_y(k, Y_SYMBOL)
        if k == 1:
            pair_latex = "\\left(x + \\frac{1}{x}\\right)"
            pair_plain = "(x + 1/x)"
        else:
            pair_latex = f"\\left(x^{{{k}}} + \\frac{{1}}{{x^{{{k}}}}}\\right)"
            pair_plain = f"(x^{k} + 1/x^{k})"
        sign = "" if not laurent_latex_parts else (" + " if coeff_k > 0 else " - ")
        if not laurent_latex_parts and coeff_k < 0:
            sign = "-"
        mag = abs(coeff_k)
        c_latex = "" if mag == 1 else sp.latex(mag)
        c_plain = "" if mag == 1 else (str(int(mag.p)) if mag.q == 1 else f"({int(mag.p)}/{int(mag.q)})")
        laurent_latex_parts.append(f"{sign}{c_latex}{pair_latex}")
        laurent_plain_parts.append(f"{sign}{c_plain}{pair_plain}")

    center_coeff = q_coeffs.get(m, Rational(0))
    if center_coeff != 0:
        r_y_expr += center_coeff
        sign = "" if not laurent_latex_parts else (" + " if center_coeff > 0 else " - ")
        if not laurent_latex_parts and center_coeff < 0:
            sign = "-"
        mag = abs(center_coeff)
        laurent_latex_parts.append(f"{sign}{sp.latex(mag)}")
        laurent_plain_parts.append(f"{sign}{int(mag.p) if mag.q == 1 else f'{int(mag.p)}/{int(mag.q)}'}")

    r_y_expr = sp.expand(r_y_expr)

    # Self-verify mathematical identity R(x + 1/x) * x^m == Q(x)
    check_expr = sp.expand((r_y_expr.subs(Y_SYMBOL, X_SYMBOL + 1 / X_SYMBOL)) * (X_SYMBOL**m) - reduced_x_expr)
    if check_expr != 0:
        raise RuntimeError(f"Internal substitution check failed: residual = {check_expr}")

    steps.append(
        {
            "step_number": step_num,
            "title": f"Divide by x^{m} and group symmetric terms",
            "explanation": f"Since a₀ ≠ 0, x = 0 is not a root. Dividing the degree-{q_deg} quotient by x^{m} pairs xᵏ and 1/xᵏ.",
            "latex": f"{''.join(laurent_latex_parts)} = 0",
            "plain_text": f"{''.join(laurent_plain_parts)} = 0",
        }
    )
    step_num += 1

    steps.append(
        {
            "step_number": step_num,
            "title": "Substitute y = x + 1/x to reduce degree",
            "explanation": (
                f"Using xᵏ + 1/xᵏ identities in y = x + 1/x halves the degree from {q_deg} down to {m}."
            ),
            "latex": f"R(y) = {sp.latex(r_y_expr)} = 0",
            "plain_text": f"R(y) = {str(r_y_expr).replace('**', '^')} = 0",
        }
    )
    step_num += 1

    # Solve R(y) = 0
    y_records = solve_univariate_poly(r_y_expr, Y_SYMBOL)
    steps.append(
        {
            "step_number": step_num,
            "title": "Solve the reduced polynomial R(y) = 0",
            "explanation": f"Obtained {len(y_records)} distinct value(s) of y ({sum(r.multiplicity for r in y_records)} with multiplicity).",
            "latex": "y \\in \\{" + ",\\; ".join(
                sp.latex(r.sympy_value).replace("\\mathrm{i}", "i") if r.is_exact and r.sympy_value is not None else format_root_label(r)
                for r in y_records
            ) + "\\}",
            "plain_text": "y = " + ", ".join(format_root_label(r) for r in y_records),
        }
    )
    step_num += 1

    # Back-substitute each y_j into x^2 - y_j * x + 1 = 0
    recovered_x: List[RootRecord] = list(mandatory_records)
    back_sub_notes: List[str] = []

    for y_rec in y_records:
        if y_rec.is_exact and y_rec.sympy_value is not None:
            yv = y_rec.sympy_value
            quad_expr = X_SYMBOL**2 - yv * X_SYMBOL + 1
            x_dict = sp.roots(quad_expr, X_SYMBOL, multiple=False)
            for xv, x_mult in x_dict.items():
                simplified_x = sp.simplify(xv)
                cv = expr_to_complex(simplified_x)
                recovered_x.append(
                    RootRecord(
                        sympy_value=simplified_x,
                        complex_value=cv,
                        multiplicity=int(x_mult * y_rec.multiplicity),
                        is_exact=True,
                        is_real=is_complex_real(cv),
                    )
                )
            y_label = format_root_label(y_rec)
            back_sub_notes.append(f"y = {y_label} → x² - ({y_label})x + 1 = 0")
        else:
            yc = y_rec.complex_value
            disc = cmath.sqrt(yc * yc - 4.0)
            x1 = (yc + disc) / 2.0
            x2 = (yc - disc) / 2.0
            for xv in (x1, x2):
                cleaned = complex(
                    0.0 if abs(xv.real) < 1e-12 else xv.real,
                    0.0 if abs(xv.imag) < 1e-12 else xv.imag,
                )
                recovered_x.append(
                    RootRecord(
                        sympy_value=None,
                        complex_value=cleaned,
                        multiplicity=y_rec.multiplicity,
                        is_exact=False,
                        is_real=is_complex_real(cleaned),
                    )
                )
            back_sub_notes.append(f"y ≈ {format_root_label(y_rec)} → numerical quadratic roots")

    merged_roots = merge_root_records(recovered_x)
    steps.append(
        {
            "step_number": step_num,
            "title": "Back-substitute each y into x² − yx + 1 = 0",
            "explanation": "Solve each quadratic x + 1/x = yₖ to recover the reciprocal pairs of x.",
            "latex": "x = \\frac{y_{k} \\pm \\sqrt{y_{k}^{2} - 4}}{2}",
            "plain_text": "; ".join(back_sub_notes),
        }
    )

    return {
        "method": "substitution",
        "title": "Substitution Method (y = x + 1/x)",
        "applicable": True,
        "status_note": f"Reduced degree from {q_deg} to {m} via y = x + 1/x (identity verified symbolically).",
        "steps": steps,
        "intermediate_results": {
            "extracted_factor": format_expr_plain(extracted_factor_expr),
            "even_reciprocal_quotient": format_expr_plain(reduced_x_expr),
            "substitution_power": m,
            "reduced_degree": m,
            "back_substitutions": back_sub_notes,
        },
        "reduced_equation_text": f"{str(r_y_expr).replace('**', '^')} = 0",
        "reduced_equation_latex": f"{sp.latex(r_y_expr)} = 0",
        "y_roots": [root_record_to_dict(r) for r in y_records],
        "roots": [root_record_to_dict(r) for r in merged_roots],
    }
