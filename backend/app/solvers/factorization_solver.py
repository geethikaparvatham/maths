"""Method 1: Factorization solver using SymPy exact rational factorization
with student-friendly step-by-step property / operation annotations.
"""

from __future__ import annotations

from typing import List

import sympy as sp

from app.utils.math_helpers import (
    RootRecord,
    format_root_label,
    merge_root_records,
    root_record_to_dict,
    solve_univariate_poly,
)
from app.utils.parser import ParsedEquation, X_SYMBOL, format_expr_latex, format_expr_plain


def solve_by_factorization(parsed: ParsedEquation) -> dict:
    """Factorize P(x) over QQ, solve each factor individually, and explain every step."""
    expr = parsed.expr
    coeff_content, raw_factors = sp.factor_list(expr, X_SYMBOL)

    steps = [
        {
            "step_number": 1,
            "title": "Identify the normalized equation",
            "property_used": "Standard polynomial form P(x) = 0",
            "operation": "Write terms in descending powers of x",
            "explanation": f"Begin with the degree-{parsed.degree} polynomial equation equal to zero.",
            "latex": f"{format_expr_latex(expr)} = 0",
            "plain_text": f"{format_expr_plain(expr)} = 0",
        }
    ]
    step_num = 2

    # Detect biquadratic / even-power substitution opportunity (e.g., x^4 - 5x^2 + 4 = 0)
    if parsed.degree == 4 and all(p % 2 == 0 for p in parsed.coeffs.keys()):
        u_sym = sp.Symbol("u")
        u_expr = sp.expand(
            sum(c * (u_sym ** (p // 2)) for p, c in parsed.coeffs.items())
        )
        u_factored = sp.factor(u_expr)
        quad_pair_expr = u_factored.subs(u_sym, X_SYMBOL**2)
        steps.append(
            {
                "step_number": step_num,
                "title": "Recognize biquadratic structure (let u = x²)",
                "property_used": "Even-power quadratic substitution",
                "operation": "Replace x² with u and factor the quadratic in u",
                "explanation": "Because only even powers appear, substituting u = x² simplifies the equation immediately.",
                "latex": f"{sp.latex(u_expr)} = 0 \\implies {sp.latex(u_factored)} = 0 \\implies {sp.latex(quad_pair_expr)} = 0",
                "plain_text": f"{str(u_expr).replace('**', '^')} = 0 -> {str(quad_pair_expr).replace('**', '^')} = 0",
            }
        )
        step_num += 1

    factored_expr = sp.factor(expr)
    steps.append(
        {
            "step_number": step_num,
            "title": "Complete factorization over exact rationals",
            "property_used": "Polynomial factorization over ℚ",
            "operation": "Decompose into irreducible rational factors",
            "explanation": (
                f"Decomposed P(x) into {len(raw_factors)} distinct irreducible factor(s) over ℚ."
                if len(raw_factors) > 1 or (raw_factors and raw_factors[0][1] > 1)
                else "P(x) is irreducible over ℚ, so solve it directly as a single factor."
            ),
            "latex": f"{sp.latex(factored_expr)} = 0",
            "plain_text": f"{str(factored_expr).replace('**', '^')} = 0",
        }
    )
    step_num += 1

    factors_info: List[dict] = []
    all_records: List[RootRecord] = []

    for factor_expr, mult in raw_factors:
        f_poly = sp.Poly(factor_expr, X_SYMBOL)
        f_deg = f_poly.degree()
        if f_deg <= 0:
            continue

        factor_roots = solve_univariate_poly(factor_expr, X_SYMBOL)
        adjusted_roots = [
            RootRecord(
                sympy_value=r.sympy_value,
                complex_value=r.complex_value,
                multiplicity=r.multiplicity * int(mult),
                is_exact=r.is_exact,
                is_real=r.is_real,
            )
            for r in factor_roots
        ]
        all_records.extend(adjusted_roots)

        roots_labels = [
            f"{format_root_label(r)}" + (f" (mult. {r.multiplicity})" if r.multiplicity > 1 else "")
            for r in adjusted_roots
        ]
        factors_info.append(
            {
                "factor_text": format_expr_plain(factor_expr),
                "factor_latex": format_expr_latex(factor_expr),
                "multiplicity": int(mult),
                "degree": f_deg,
                "roots_text": roots_labels,
            }
        )

        exact_tag = "exact symbolic formula" if all(r.is_exact for r in factor_roots) else "numerical approximation"
        mult_note = f" (repeated {mult}×)" if mult > 1 else ""
        latex_roots = ",\\; ".join(
            sp.latex(r.sympy_value).replace("\\mathrm{i}", "i")
            if r.is_exact and r.sympy_value is not None
            else format_root_label(r)
            for r in factor_roots
        )
        steps.append(
            {
                "step_number": step_num,
                "title": f"Solve factor {format_expr_plain(factor_expr)}{mult_note} = 0",
                "property_used": "Zero-product property (A · B = 0 ⇒ A = 0 or B = 0)",
                "operation": f"Set degree-{f_deg} factor equal to zero and solve",
                "explanation": f"Solved using {exact_tag}.",
                "latex": f"{format_expr_latex(factor_expr)} = 0 \\implies x \\in \\{{{latex_roots}\\}}",
                "plain_text": f"Roots: {', '.join(roots_labels)}",
            }
        )
        step_num += 1

    merged = merge_root_records(all_records)
    has_numeric = any(not r.is_exact for r in merged)
    final_latex = ",\\; ".join(
        sp.latex(r.sympy_value).replace("\\mathrm{i}", "i")
        if r.is_exact and r.sympy_value is not None
        else format_root_label(r)
        for r in merged
    )
    steps.append(
        {
            "step_number": step_num,
            "title": "Final answer (all roots with multiplicities)",
            "property_used": "Combined solution set",
            "operation": "Merge duplicate roots and count multiplicities",
            "explanation": (
                f"Total of {sum(r.multiplicity for r in merged)} root(s) counted with multiplicity "
                f"({'includes numerical approximations' if has_numeric else 'all exact symbolic values'})."
            ),
            "latex": f"x \\in \\{{{final_latex}\\}}",
            "plain_text": ", ".join(
                f"{format_root_label(r)}" + (f" (mult. {r.multiplicity})" if r.multiplicity > 1 else "")
                for r in merged
            ),
        }
    )

    return {
        "method": "factorization",
        "title": "Factorization Method",
        "applicable": True,
        "status_note": (
            f"Factored into {len(factors_info)} distinct irreducible rational factor(s) "
            f"(extracted rational content: {coeff_content})."
        ),
        "steps": steps,
        "intermediate_results": {
            "content": str(coeff_content),
            "factored_form": str(factored_expr).replace("**", "^"),
            "factored_latex": sp.latex(factored_expr),
            "factor_count": len(factors_info),
        },
        "factors": factors_info,
        "roots": [root_record_to_dict(r) for r in merged],
    }
