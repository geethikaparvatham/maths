"""Method 4: Numerical solver using NumPy companion-matrix eigenvalues,
SciPy Brent refinement for real roots, and SymPy high-precision nroots polish.
"""

from __future__ import annotations

from typing import List

import numpy as np
import sympy as sp
from scipy import optimize

from app.utils.math_helpers import (
    RootRecord,
    dense_coeffs_float,
    evaluate_poly_float,
    format_complex_plain,
    is_complex_real,
    merge_root_records,
    root_record_to_dict,
)
from app.utils.parser import ParsedEquation, format_expr_latex, format_expr_plain


def _refine_real_root_scipy(coeffs_desc: List[float], approx_x: float) -> float:
    """Refine an isolated simple real root with scipy.optimize.brentq when bracketed."""
    f = lambda x: float(np.polyval(coeffs_desc, x))
    delta = max(1e-4, abs(approx_x) * 1e-3)
    for scale in (1.0, 5.0, 25.0):
        a = approx_x - delta * scale
        b = approx_x + delta * scale
        fa, fb = f(a), f(b)
        if np.isfinite(fa) and np.isfinite(fb) and fa * fb < 0:
            try:
                return float(optimize.brentq(f, a, b, xtol=1e-13, maxiter=100))
            except Exception:
                break
    return approx_x


def solve_numerically(parsed: ParsedEquation) -> dict:
    """Solve any polynomial numerically and clearly label outputs as approximations."""
    coeffs_desc = dense_coeffs_float(parsed.coeffs, parsed.degree)

    # 1. Companion-matrix roots via NumPy (works for any degree & complex roots)
    np_raw = [complex(z) for z in np.roots(coeffs_desc)]

    # 2. High-precision polish via SymPy nroots when available
    polished: List[complex] = []
    used_engine = "NumPy companion matrix + SciPy brentq refinement"
    try:
        sym_nroots = parsed.poly.nroots(n=20, maxsteps=120)
        if len(sym_nroots) == parsed.degree:
            polished = [complex(z) for z in sym_nroots]
            used_engine = "SymPy nroots (20-digit) + SciPy brentq refinement"
        else:
            polished = np_raw
    except Exception:
        polished = np_raw

    records: List[RootRecord] = []
    for z in polished:
        cleaned_re = 0.0 if abs(z.real) < 1e-11 else float(z.real)
        cleaned_im = 0.0 if abs(z.imag) < 1e-11 else float(z.imag)
        if abs(cleaned_im) <= 1e-9 * max(1.0, abs(cleaned_re)):
            refined_x = _refine_real_root_scipy(coeffs_desc, cleaned_re)
            cleaned = complex(0.0 if abs(refined_x) < 1e-11 else refined_x, 0.0)
            is_real = True
        else:
            cleaned = complex(cleaned_re, cleaned_im)
            is_real = False

        records.append(
            RootRecord(
                sympy_value=None,
                complex_value=cleaned,
                multiplicity=1,
                is_exact=False,
                is_real=is_real,
            )
        )

    merged = merge_root_records(records, tol=1e-5)

    # Compute worst numerical residual |P(r)|
    max_residual = 0.0
    for rec in merged:
        res = abs(complex(np.polyval(coeffs_desc, rec.complex_value)))
        max_residual = max(max_residual, float(res))

    real_roots = [r for r in merged if r.is_real]
    complex_roots = [r for r in merged if not r.is_real]

    steps = [
        {
            "step_number": 1,
            "title": "Form numerical coefficient vector",
            "property_used": "Standard descending polynomial representation",
            "operation": "Extract coefficients for numerical root finding",
            "explanation": (
                f"Converted the degree-{parsed.degree} polynomial into its numerical "
                "coefficient array ordered from highest power to constant term."
            ),
            "latex": f"P(x) = {format_expr_latex(parsed.expr)} = 0",
            "plain_text": f"P(x) = {format_expr_plain(parsed.expr)} = 0",
        },
        {
            "step_number": 2,
            "title": "Compute all complex approximations",
            "property_used": "Fundamental Theorem of Algebra (degree n ⇒ n roots with multiplicity)",
            "operation": used_engine,
            "explanation": (
                "Numerical algorithms locate approximate roots across the real line and complex plane. "
                "Because these are floating-point approximations, check exact methods when available."
            ),
            "latex": None,
            "plain_text": f"Found {len(merged)} distinct approximate root(s): {len(real_roots)} real, {len(complex_roots)} complex.",
        },
        {
            "step_number": 3,
            "title": "Estimate numerical accuracy",
            "property_used": "Residual check |P(r)| ≈ 0",
            "operation": "Evaluate |P(r)| for each numerical approximation",
            "explanation": (
                f"Maximum observed residual across approximate roots is {max_residual:.2e}. "
                "Values close to zero confirm accurate numerical convergence."
            ),
            "latex": None,
            "plain_text": ", ".join(
                f"{format_complex_plain(r.complex_value, digits=6)}"
                + (f" (mult. {r.multiplicity})" if r.multiplicity > 1 else "")
                for r in merged
            ),
        },
    ]

    return {
        "method": "numerical",
        "title": "Numerical Solving (Approximate)",
        "applicable": True,
        "status_note": (
            f"Numerical approximations computed via {used_engine} "
            f"(max |P(r)| = {max_residual:.2e})."
        ),
        "steps": steps,
        "intermediate_results": {
            "engine": used_engine,
            "max_residual": max_residual,
            "real_root_count": len(real_roots),
            "complex_root_count": len(complex_roots),
            "is_numerical_approximation": True,
        },
        "roots": [root_record_to_dict(r) for r in merged],
    }
