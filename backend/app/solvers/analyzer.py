"""Polynomial and reciprocal / anti-reciprocal symmetry analyzer."""

from __future__ import annotations

from typing import Dict, List, Optional

import sympy as sp
from sympy import Rational

from app.utils.parser import (
    ParsedEquation,
    X_SYMBOL,
    format_expr_latex,
    format_poly_plain,
    format_rational_plain,
)


def _coeff(coeffs: Dict[int, Rational], power: int) -> Rational:
    return coeffs.get(power, Rational(0))


def analyze_equation(parsed: ParsedEquation) -> dict:
    """Analyze degree, coefficients, missing terms, and reciprocal symmetry."""
    n = parsed.degree
    coeffs = parsed.coeffs
    expr = parsed.expr

    dense_desc = [_coeff(coeffs, p) for p in range(n, -1, -1)]
    missing_powers = [p for p in range(n - 1, -1, -1) if p not in coeffs]
    sparse_terms = [
        {
            "power": p,
            "numerator": str(int(coeffs[p].p)),
            "denominator": str(int(coeffs[p].q)),
            "text": format_rational_plain(coeffs[p]),
            "decimal": float(coeffs[p]),
        }
        for p in sorted(coeffs.keys(), reverse=True)
    ]

    min_power = min(coeffs.keys())
    has_zero_root = min_power > 0
    zero_root_mult = min_power if has_zero_root else 0

    # SymPy polynomial identity check: P(x) == ± x^n * P(1/x)
    reversed_expr = sp.expand((X_SYMBOL**n) * expr.subs(X_SYMBOL, 1 / X_SYMBOL))
    is_reciprocal = sp.expand(expr - reversed_expr) == 0
    is_anti_reciprocal = sp.expand(expr + reversed_expr) == 0

    # Coefficient pair audit (k vs n - k for k = 0 .. n // 2)
    matching_pairs: List[str] = []
    violating_pairs: List[str] = []
    half = n // 2

    for k in range(half + 1):
        mirror = n - k
        ck = _coeff(coeffs, k)
        cm = _coeff(coeffs, mirror)
        ck_str = format_rational_plain(ck)
        cm_str = format_rational_plain(cm)
        if k == mirror:
            if is_anti_reciprocal and ck == 0:
                matching_pairs.append(f"a_{k} = 0 (satisfies a_{k} = -a_{k})")
            elif is_reciprocal:
                matching_pairs.append(f"a_{k} = {ck_str} (middle term)")
            elif ck != 0:
                violating_pairs.append(f"a_{k} = {ck_str} (non-zero middle term blocks anti-reciprocal)")
        else:
            if ck == cm:
                matching_pairs.append(f"a_{k} = a_{mirror} = {ck_str}")
            elif ck == -cm:
                matching_pairs.append(f"a_{k} = -a_{mirror} ({ck_str} vs {cm_str})")
            else:
                violating_pairs.append(f"a_{k} = {ck_str} vs a_{mirror} = {cm_str}")

    parity = "even" if n % 2 == 0 else "odd"
    middle_term_is_zero: Optional[bool] = None
    if n % 2 == 0:
        middle_term_is_zero = _coeff(coeffs, n // 2) == 0

    mandatory_factors: List[str] = []
    mandatory_roots: List[str] = []

    if is_reciprocal:
        classification = "reciprocal"
        label = f"Reciprocal ({parity.capitalize()} Degree {n})"
        condition_latex = "P(x) = x^{n} P\\!\\left(\\frac{1}{x}\\right)"
        identity_check_latex = (
            f"x^{{{n}}} P\\!\\left(\\frac{{1}}{{x}}\\right) = {format_expr_latex(reversed_expr)} = P(x)"
        )
        if n % 2 == 1:
            mandatory_factors = ["x + 1"]
            mandatory_roots = ["-1"]
            explanation = (
                f"Every coefficient satisfies aₖ = aₙ₋ₖ, so P(x) = x^{n}P(1/x). "
                "Because the degree is odd, P(-1) = 0 guarantees (x + 1) is a factor."
            )
        else:
            explanation = (
                f"Every coefficient satisfies aₖ = aₙ₋ₖ, so P(x) = x^{n}P(1/x). "
                "Because the degree is even, dividing by xᵐ and substituting y = x + 1/x halves the degree."
            )
    elif is_anti_reciprocal:
        classification = "anti_reciprocal"
        label = f"Anti-Reciprocal ({parity.capitalize()} Degree {n})"
        condition_latex = "P(x) = -x^{n} P\\!\\left(\\frac{1}{x}\\right)"
        identity_check_latex = (
            f"x^{{{n}}} P\\!\\left(\\frac{{1}}{{x}}\\right) = {format_expr_latex(reversed_expr)} = -P(x)"
        )
        if n % 2 == 1:
            mandatory_factors = ["x - 1"]
            mandatory_roots = ["1"]
            explanation = (
                f"Every coefficient satisfies aₖ = -aₙ₋ₖ, so P(x) = -x^{n}P(1/x). "
                "Because the degree is odd, P(1) = 0 guarantees (x - 1) is a factor."
            )
        else:
            mandatory_factors = ["x - 1", "x + 1"]
            mandatory_roots = ["1", "-1"]
            explanation = (
                f"Every coefficient satisfies aₖ = -aₙ₋ₖ and middle term a_{n // 2} = 0. "
                "Both x = 1 and x = -1 are guaranteed roots, so (x² - 1) divides P(x)."
            )
    else:
        classification = "neither"
        label = f"Non-Reciprocal ({parity.capitalize()} Degree {n})"
        condition_latex = "P(x) \\neq \\pm x^{n} P\\!\\left(\\frac{1}{x}\\right)"
        identity_check_latex = (
            f"x^{{{n}}} P\\!\\left(\\frac{{1}}{{x}}\\right) = {format_expr_latex(reversed_expr)} \\neq \\pm P(x)"
        )
        if has_zero_root:
            explanation = (
                f"Constant term a₀ = 0, giving x = 0 with multiplicity {zero_root_mult}. "
                "A reciprocal or anti-reciprocal polynomial requires a₀ = ±aₙ ≠ 0."
            )
        else:
            explanation = (
                "Coefficient symmetry aₖ = ±aₙ₋ₖ does not hold for all indices, "
                "so the equation is neither reciprocal nor anti-reciprocal."
            )

    # Determine polynomial structure label cleanly
    deg_names = {1: "Linear", 2: "Quadratic", 3: "Cubic", 4: "Quartic", 5: "Quintic", 6: "Sextic"}
    structure_parts = [deg_names.get(n, f"Degree-{n} polynomial")]
    if _coeff(coeffs, n) == 1:
        structure_parts.append("monic")
    else:
        structure_parts.append("non-monic")
    if missing_powers:
        structure_parts.append("sparse (missing terms)")
    else:
        structure_parts.append("complete")
    is_even_powers_only = n >= 4 and n % 2 == 0 and all(p % 2 == 0 for p in coeffs.keys())
    if is_even_powers_only:
        structure_parts.append("biquadratic / even-power")
    polynomial_structure = " · ".join(structure_parts)

    # Determine applicable methods honestly
    applicable_methods = ["factorization"]
    if is_reciprocal or is_anti_reciprocal:
        applicable_methods.extend(["substitution", "symmetrical"])
    applicable_methods.append("numerical")

    if is_reciprocal or is_anti_reciprocal:
        recommended_method = "substitution" if n >= 4 or (n == 2 and is_reciprocal) else "factorization"
    elif n <= 4:
        recommended_method = "factorization"
    else:
        recommended_method = "numerical"

    normalized_expr = format_poly_plain(coeffs, "x")
    normalized_eq = f"{normalized_expr} = 0"

    return {
        "raw_input": parsed.raw_input,
        "normalized_equation": normalized_eq,
        "normalized_expression": normalized_expr,
        "latex": f"{format_expr_latex(expr)} = 0",
        "degree": n,
        "polynomial_structure": polynomial_structure,
        "leading_coefficient": format_rational_plain(_coeff(coeffs, n)),
        "constant_term": format_rational_plain(_coeff(coeffs, 0)),
        "coefficients": sparse_terms,
        "dense_coefficients": [format_rational_plain(c) for c in dense_desc],
        "missing_powers": missing_powers,
        "warnings": list(parsed.warnings),
        "symmetry": {
            "classification": classification,
            "label": label,
            "is_reciprocal": is_reciprocal,
            "is_anti_reciprocal": is_anti_reciprocal,
            "parity": parity,
            "condition_latex": condition_latex,
            "identity_check_latex": identity_check_latex,
            "matching_pairs": matching_pairs,
            "violating_pairs": violating_pairs,
            "mandatory_factors": mandatory_factors,
            "mandatory_roots": mandatory_roots,
            "has_zero_root": has_zero_root,
            "zero_root_multiplicity": zero_root_mult,
            "middle_term_is_zero": middle_term_is_zero,
            "explanation": explanation,
        },
        "applicable_methods": applicable_methods,
        "recommended_method": recommended_method,
    }
