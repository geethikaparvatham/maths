"""Automatic calculus-based graph analysis using SymPy derivatives and NumPy.

Calculates:
- First derivative P'(x) and second derivative P''(x)
- X-intercepts and Y-intercept
- Critical points / turning points (local max, local min, stationary inflection)
- Inflection points (concavity changes)
- Increasing / decreasing intervals
- Positive / negative intervals
- Even / odd function symmetry
- End behaviour as x -> ±∞
- Distinct real root count
"""

from __future__ import annotations

from typing import Dict, List, Optional, Tuple

import numpy as np
import sympy as sp

from app.utils.math_helpers import (
    RootRecord,
    dense_coeffs_float,
    format_root_label,
    format_root_latex,
    solve_univariate_poly,
)
from app.utils.parser import ParsedEquation, X_SYMBOL, format_expr_latex, format_expr_plain


def _fmt_num(val: float, digits: int = 4) -> str:
    cleaned = 0.0 if abs(val) < 1e-10 else val
    return f"{cleaned:.{digits}g}"


def _format_interval(lo: Optional[float], hi: Optional[float]) -> Tuple[str, str]:
    lo_t = "-∞" if lo is None else _fmt_num(lo)
    hi_t = "+∞" if hi is None else _fmt_num(hi)
    lo_l = "-\\infty" if lo is None else _fmt_num(lo)
    hi_l = "+\\infty" if hi is None else _fmt_num(hi)
    return f"({lo_t}, {hi_t})", f"\\left({lo_l},\\; {hi_l}\\right)"


def _sample_point_between(lo: Optional[float], hi: Optional[float]) -> float:
    if lo is None and hi is None:
        return 0.0
    if lo is None:
        return hi - 1.0
    if hi is None:
        return lo + 1.0
    return 0.5 * (lo + hi)


def analyze_graph_properties(
    parsed: ParsedEquation,
    roots: List[RootRecord],
) -> dict:
    """Compute exact & numerical graph characteristics from P(x), P'(x), and P''(x)."""
    expr = parsed.expr
    n = parsed.degree
    coeffs_desc = dense_coeffs_float(parsed.coeffs, n)
    lead_float = coeffs_desc[0]

    d1_expr = sp.expand(sp.diff(expr, X_SYMBOL))
    d2_expr = sp.expand(sp.diff(d1_expr, X_SYMBOL))
    d1_coeffs = list(np.polyder(coeffs_desc)) if n >= 1 else [0.0]
    d2_coeffs = list(np.polyder(d1_coeffs)) if n >= 2 else [0.0]

    # 1. X-intercepts (distinct real roots) & Y-intercept
    real_roots = sorted(
        (r for r in roots if r.is_real),
        key=lambda r: r.complex_value.real,
    )
    x_intercepts = [
        {
            "x": 0.0 if abs(r.complex_value.real) < 1e-12 else float(r.complex_value.real),
            "y": 0.0,
            "label": format_root_label(r),
            "latex": f"\\left({format_root_latex(r)},\\; 0\\right)",
            "multiplicity": r.multiplicity,
            "behavior": "touches (tangent)" if r.multiplicity % 2 == 0 else "crosses x-axis",
        }
        for r in real_roots
    ]

    y_int_sym = sp.simplify(expr.subs(X_SYMBOL, 0))
    y_int_val = float(y_int_sym.evalf())
    y_intercept = {
        "x": 0.0,
        "y": 0.0 if abs(y_int_val) < 1e-12 else y_int_val,
        "exact_text": str(y_int_sym),
        "latex": f"\\left(0,\\; {sp.latex(y_int_sym)}\\right)",
    }

    # 2. Critical points (P'(x) = 0) and turning-point classification
    crit_records = solve_univariate_poly(d1_expr, X_SYMBOL) if n >= 2 else []
    real_crits = sorted(
        (r for r in crit_records if r.is_real),
        key=lambda r: r.complex_value.real,
    )

    turning_points: List[dict] = []
    local_maxima: List[dict] = []
    local_minima: List[dict] = []
    stationary_inflections: List[dict] = []

    for idx, crit in enumerate(real_crits):
        cx = 0.0 if abs(crit.complex_value.real) < 1e-12 else float(crit.complex_value.real)
        cy = float(np.polyval(coeffs_desc, cx))
        cy = 0.0 if abs(cy) < 1e-11 else cy

        exact_x_text = format_root_label(crit) if crit.is_exact else None
        exact_y_text = None
        if crit.is_exact and crit.sympy_value is not None:
            try:
                y_sym = sp.simplify(expr.subs(X_SYMBOL, crit.sympy_value))
                exact_y_text = str(y_sym).replace("**", "^")
            except Exception:
                exact_y_text = None

        # Second derivative test first; fallback to first-derivative sign change if P''(c) ≈ 0
        d2_val = float(np.polyval(d2_coeffs, cx)) if n >= 2 else 0.0
        scale = max(1.0, sum(abs(c) * (abs(cx) ** (len(d2_coeffs) - 1 - k)) for k, c in enumerate(d2_coeffs)))

        if d2_val < -1e-8 * scale:
            kind = "local_maximum"
            label = "Local Maximum"
            reason = "Second derivative test: P''(x) < 0"
        elif d2_val > 1e-8 * scale:
            kind = "local_minimum"
            label = "Local Minimum"
            reason = "Second derivative test: P''(x) > 0"
        else:
            # First derivative sign test around critical point (without crossing neighboring crits)
            prev_cx = real_crits[idx - 1].complex_value.real if idx > 0 else cx - 1.0
            next_cx = real_crits[idx + 1].complex_value.real if idx + 1 < len(real_crits) else cx + 1.0
            eps = min(0.1, 0.25 * (cx - prev_cx), 0.25 * (next_cx - cx))
            slope_left = float(np.polyval(d1_coeffs, cx - eps))
            slope_right = float(np.polyval(d1_coeffs, cx + eps))
            if slope_left > 0 and slope_right < 0:
                kind = "local_maximum"
                label = "Local Maximum"
                reason = "P'(x) changes from + to − across x"
            elif slope_left < 0 and slope_right > 0:
                kind = "local_minimum"
                label = "Local Minimum"
                reason = "P'(x) changes from − to + across x"
            else:
                kind = "stationary_inflection"
                label = "Stationary Inflection"
                reason = "P'(x) = 0 and P''(x) = 0 without sign change in slope"

        pt = {
            "x": cx,
            "y": cy,
            "x_text": exact_x_text or _fmt_num(cx),
            "y_text": exact_y_text or _fmt_num(cy),
            "kind": kind,
            "label": label,
            "reason": reason,
            "is_exact": crit.is_exact,
        }
        turning_points.append(pt)
        if kind == "local_maximum":
            local_maxima.append(pt)
        elif kind == "local_minimum":
            local_minima.append(pt)
        else:
            stationary_inflections.append(pt)

    # 3. Inflection points (concavity change where P''(x) = 0)
    inflection_points: List[dict] = []
    if n >= 3:
        d2_records = solve_univariate_poly(d2_expr, X_SYMBOL)
        real_d2 = sorted(
            (r for r in d2_records if r.is_real),
            key=lambda r: r.complex_value.real,
        )
        for idx, rec in enumerate(real_d2):
            ix = 0.0 if abs(rec.complex_value.real) < 1e-12 else float(rec.complex_value.real)
            prev_ix = real_d2[idx - 1].complex_value.real if idx > 0 else ix - 1.0
            next_ix = real_d2[idx + 1].complex_value.real if idx + 1 < len(real_d2) else ix + 1.0
            eps = min(0.1, 0.25 * (ix - prev_ix), 0.25 * (next_ix - ix))
            c_left = float(np.polyval(d2_coeffs, ix - eps))
            c_right = float(np.polyval(d2_coeffs, ix + eps))
            if c_left * c_right < 0:
                iy = float(np.polyval(coeffs_desc, ix))
                iy = 0.0 if abs(iy) < 1e-11 else iy
                inflection_points.append(
                    {
                        "x": ix,
                        "y": iy,
                        "x_text": format_root_label(rec) if rec.is_exact else _fmt_num(ix),
                        "y_text": _fmt_num(iy),
                        "concavity_change": (
                            "down → up" if c_left < 0 else "up → down"
                        ),
                    }
                )

    # 4. Increasing & decreasing intervals (sign of P'(x))
    crit_xs = [p["x"] for p in turning_points]
    increasing_intervals: List[dict] = []
    decreasing_intervals: List[dict] = []
    bounds_c: List[Optional[float]] = [None] + crit_xs + [None]
    for i in range(len(bounds_c) - 1):
        lo, hi = bounds_c[i], bounds_c[i + 1]
        if lo is not None and hi is not None and abs(hi - lo) < 1e-9:
            continue
        mid = _sample_point_between(lo, hi)
        slope = float(np.polyval(d1_coeffs, mid))
        text, latex = _format_interval(lo, hi)
        entry = {"start": lo, "end": hi, "text": text, "latex": latex}
        if slope > 0:
            increasing_intervals.append(entry)
        elif slope < 0:
            decreasing_intervals.append(entry)

    # 5. Positive & negative intervals (sign of P(x))
    root_xs = [p["x"] for p in x_intercepts]
    positive_intervals: List[dict] = []
    negative_intervals: List[dict] = []
    bounds_r: List[Optional[float]] = [None] + root_xs + [None]
    for i in range(len(bounds_r) - 1):
        lo, hi = bounds_r[i], bounds_r[i + 1]
        if lo is not None and hi is not None and abs(hi - lo) < 1e-9:
            continue
        mid = _sample_point_between(lo, hi)
        val = float(np.polyval(coeffs_desc, mid))
        text, latex = _format_interval(lo, hi)
        entry = {"start": lo, "end": hi, "text": text, "latex": latex}
        if val > 0:
            positive_intervals.append(entry)
        elif val < 0:
            negative_intervals.append(entry)

    # 6. Function symmetry (Even / Odd / Neither) — distinct from reciprocal coefficient symmetry!
    neg_expr = sp.expand(expr.subs(X_SYMBOL, -X_SYMBOL))
    if sp.expand(neg_expr - expr) == 0:
        func_symmetry = "even"
        symmetry_label = "Even function — symmetric about the y-axis"
        symmetry_latex = "P(-x) = P(x)"
    elif sp.expand(neg_expr + expr) == 0:
        func_symmetry = "odd"
        symmetry_label = "Odd function — rotational symmetry about the origin"
        symmetry_latex = "P(-x) = -P(x)"
    else:
        func_symmetry = "neither"
        symmetry_label = "Neither even nor odd function symmetry"
        symmetry_latex = "P(-x) \\neq \\pm P(x)"

    # 7. End behaviour from degree parity and leading coefficient sign
    if n % 2 == 0:
        left_end = "+∞" if lead_float > 0 else "-∞"
        right_end = "+∞" if lead_float > 0 else "-∞"
    else:
        left_end = "-∞" if lead_float > 0 else "+∞"
        right_end = "+∞" if lead_float > 0 else "-∞"

    left_latex = left_end.replace("∞", "\\infty")
    right_latex = right_end.replace("∞", "\\infty")
    end_behaviour = {
        "as_x_to_neg_inf": left_end,
        "as_x_to_pos_inf": right_end,
        "summary": f"As x → -∞, P(x) → {left_end}; as x → +∞, P(x) → {right_end}.",
        "latex": f"\\lim_{{x\\to -\\infty}} P(x) = {left_latex}, \\qquad \\lim_{{x\\to +\\infty}} P(x) = {right_latex}",
    }

    return {
        "first_derivative_text": format_expr_plain(d1_expr),
        "first_derivative_latex": f"P'(x) = {format_expr_latex(d1_expr)}",
        "second_derivative_text": format_expr_plain(d2_expr),
        "second_derivative_latex": f"P''(x) = {format_expr_latex(d2_expr)}",
        "x_intercepts": x_intercepts,
        "y_intercept": y_intercept,
        "turning_points": turning_points,
        "local_maxima": local_maxima,
        "local_minima": local_minima,
        "stationary_inflections": stationary_inflections,
        "inflection_points": inflection_points,
        "increasing_intervals": increasing_intervals,
        "decreasing_intervals": decreasing_intervals,
        "positive_intervals": positive_intervals,
        "negative_intervals": negative_intervals,
        "symmetry": func_symmetry,
        "symmetry_label": symmetry_label,
        "symmetry_latex": symmetry_latex,
        "end_behaviour": end_behaviour,
        "distinct_real_root_count": len(real_roots),
        "total_real_root_count": sum(r.multiplicity for r in real_roots),
        "complex_root_count": sum(r.multiplicity for r in roots if not r.is_real),
    }
