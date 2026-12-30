"""Method C: Symmetrical solver emphasizing term pairing and reciprocal root relationships."""

from __future__ import annotations

from typing import List

import sympy as sp
from sympy import Rational

from app.utils.math_helpers import (
    compute_reciprocal_pairs,
    root_record_to_dict,
    solve_univariate_poly,
)
from app.utils.parser import ParsedEquation, format_rational_plain


def solve_by_symmetrical(parsed: ParsedEquation, analysis: dict, substitution_result: dict) -> dict:
    """Group equidistant symmetric terms and explain all reciprocal root pairs."""
    sym = analysis["symmetry"]
    is_recip = sym["is_reciprocal"]
    is_anti = sym["is_anti_reciprocal"]
    n = parsed.degree
    coeffs = parsed.coeffs

    if not is_recip and not is_anti:
        all_roots = solve_univariate_poly(parsed.expr)
        pairs = compute_reciprocal_pairs(all_roots, is_sym_poly=False)
        return {
            "method": "symmetrical",
            "title": "Symmetrical Method",
            "applicable": False,
            "status_note": (
                "The polynomial lacks reciprocal/anti-reciprocal symmetry, so "
                "roots do not form guaranteed (r, 1/r) pairs."
            ),
            "steps": [
                {
                    "step_number": 1,
                    "title": "Test equidistant coefficient pairs",
                    "explanation": sym["explanation"],
                    "latex": sym["identity_check_latex"],
                    "plain_text": "Violations: " + "; ".join(sym["violating_pairs"][:4]),
                }
            ],
            "intermediate_results": {
                "applicable": False,
                "symmetry_type": "none",
            },
            "reciprocal_pairs": pairs,
            "roots": [root_record_to_dict(r) for r in all_roots],
        }

    # Construct explicit symmetric term pairing a_k(x^(n-k) ± x^k)
    sign_char = "+" if is_recip else "-"
    pair_latex_parts: List[str] = []
    pair_plain_parts: List[str] = []
    half = (n - 1) // 2

    for k in range(half + 1):
        mirror = n - k
        ck = coeffs.get(mirror, Rational(0))
        if ck == 0:
            continue
        mag = abs(ck)
        lead_sign = "" if not pair_latex_parts else (" + " if ck > 0 else " - ")
        if not pair_latex_parts and ck < 0:
            lead_sign = "-"
        c_latex = "" if mag == 1 else sp.latex(mag)
        c_plain = "" if mag == 1 else format_rational_plain(mag)
        t_hi_l = f"x^{{{mirror}}}" if mirror > 1 else "x"
        t_lo_l = "1" if k == 0 else (f"x^{{{k}}}" if k > 1 else "x")
        t_hi_p = f"x^{mirror}" if mirror > 1 else "x"
        t_lo_p = "1" if k == 0 else (f"x^{k}" if k > 1 else "x")
        pair_latex_parts.append(f"{lead_sign}{c_latex}\\left({t_hi_l} {sign_char} {t_lo_l}\\right)")
        pair_plain_parts.append(f"{lead_sign}{c_plain}({t_hi_p} {sign_char} {t_lo_p})")

    if n % 2 == 0:
        mid = coeffs.get(n // 2, Rational(0))
        if mid != 0:
            mag = abs(mid)
            lead_sign = "" if not pair_latex_parts else (" + " if mid > 0 else " - ")
            if not pair_latex_parts and mid < 0:
                lead_sign = "-"
            m_pow_l = f"x^{{{n // 2}}}" if n // 2 > 1 else "x"
            m_pow_p = f"x^{n // 2}" if n // 2 > 1 else "x"
            pair_latex_parts.append(f"{lead_sign}{sp.latex(mag)}{m_pow_l}")
            pair_plain_parts.append(f"{lead_sign}{format_rational_plain(mag)}{m_pow_p}")

    # Solve with exact roots and pair reciprocals
    roots = solve_univariate_poly(parsed.expr)
    pairs = compute_reciprocal_pairs(roots, is_sym_poly=True)

    steps = [
        {
            "step_number": 1,
            "title": "Pair equidistant terms symmetrically",
            "explanation": (
                "Regroup coefficients aₖ and aₙ₋ₖ into palindromic sums (xⁿ⁻ᵏ + xᵏ)."
                if is_recip
                else "Regroup coefficients aₖ and aₙ₋ₖ into antipalindromic differences (xⁿ⁻ᵏ − xᵏ)."
            ),
            "latex": f"{''.join(pair_latex_parts)} = 0",
            "plain_text": f"{''.join(pair_plain_parts)} = 0",
        },
        {
            "step_number": 2,
            "title": "Apply reciprocal root theorem",
            "explanation": (
                "Because P(x) = ±xⁿP(1/x) and a₀ ≠ 0, whenever r is a root of multiplicity m, "
                "its reciprocal 1/r is also a root of multiplicity m. Self-reciprocal roots satisfy r = ±1."
            ),
            "latex": "P(r) = 0 \\iff P\\!\\left(\\frac{1}{r}\\right) = 0, \\qquad r \\neq 0",
            "plain_text": f"Mandatory roots: {', '.join(sym['mandatory_roots']) or 'none'}",
        },
    ]

    if substitution_result.get("reduced_equation_latex"):
        steps.append(
            {
                "step_number": 3,
                "title": "Link symmetric sums y = r + 1/r to reduced equation",
                "explanation": "Each reciprocal pair (r, 1/r) corresponds to one root y = r + 1/r of R(y) = 0.",
                "latex": f"R(y) = {substitution_result['reduced_equation_latex']}",
                "plain_text": substitution_result.get("reduced_equation_text"),
            }
        )

    pair_summary_lines = [
        (
            f"({p['root_1']}, {p['root_2']}) — {p['relationship']}"
            if p["root_2"] is not None
            else f"{p['root_1']} — {p['relationship']}"
        )
        for p in pairs
    ]
    steps.append(
        {
            "step_number": len(steps) + 1,
            "title": "Classify all reciprocal root pairs",
            "explanation": f"Identified {len(pairs)} root relationship group(s) across {sum(r.multiplicity for r in roots)} root(s) with multiplicity.",
            "latex": None,
            "plain_text": "; ".join(pair_summary_lines),
        }
    )

    return {
        "method": "symmetrical",
        "title": "Symmetrical Method",
        "applicable": True,
        "status_note": f"Grouped into {len(pairs)} verified reciprocal pair/group(s).",
        "steps": steps,
        "intermediate_results": {
            "symmetry_type": sym["classification"],
            "paired_expression": "".join(pair_plain_parts),
            "pair_count": len(pairs),
        },
        "reduced_equation_text": substitution_result.get("reduced_equation_text"),
        "reduced_equation_latex": substitution_result.get("reduced_equation_latex"),
        "reciprocal_pairs": pairs,
        "roots": [root_record_to_dict(r) for r in roots],
    }
