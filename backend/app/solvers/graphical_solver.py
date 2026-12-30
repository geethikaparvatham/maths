"""Graphical coordinate sampler using NumPy evaluation and SciPy brentq refinement.

Generates true y = P(x) plot data sized to keep real roots AND turning points
comfortably visible, distinguishing exact vs numerical root markers.
"""

from __future__ import annotations

from typing import List, Optional, Tuple

import numpy as np
from scipy import optimize

from app.utils.math_helpers import (
    RootRecord,
    dense_coeffs_float,
    evaluate_poly_float,
    format_root_label,
    root_record_to_dict,
)
from app.utils.parser import ParsedEquation, format_expr_latex


def _choose_interval(
    real_roots: List[float],
    turning_xs: List[float],
    x_min: Optional[float],
    x_max: Optional[float],
) -> Tuple[float, float]:
    if x_min is not None and x_max is not None and x_min < x_max:
        return float(x_min), float(x_max)

    features = list(real_roots) + list(turning_xs)
    if features:
        f_min = min(features)
        f_max = max(features)
        span = max(2.0, f_max - f_min)
        pad = max(1.0, span * 0.35)
        lo = min(-1.5, f_min - pad)
        hi = max(1.5, f_max + pad)
        lo = max(-50.0, lo)
        hi = min(50.0, hi)
        if lo >= hi:
            lo, hi = -4.0, 4.0
        return round(lo, 2), round(hi, 2)

    return -3.0, 3.0


def _refine_bracket(coeffs_desc: List[float], a: float, b: float) -> float:
    f = lambda x: float(np.polyval(coeffs_desc, x))
    try:
        return float(optimize.brentq(f, a, b, xtol=1e-13, maxiter=100))
    except Exception:
        # Fallback bisection
        lo, hi = a, b
        fa = f(lo)
        for _ in range(60):
            mid = 0.5 * (lo + hi)
            fm = f(mid)
            if abs(fm) < 1e-14 or abs(hi - lo) < 1e-13:
                return mid
            if (fa < 0 and fm < 0) or (fa > 0 and fm > 0):
                lo, fa = mid, fm
            else:
                hi = mid
        return 0.5 * (lo + hi)


def find_numerical_real_roots(
    coeffs_desc: List[float],
    x_min: float,
    x_max: float,
) -> List[float]:
    """Detect real roots numerically via sign changes (SciPy brentq) and derivative
    extrema refinement (even-multiplicity tangent roots) over [x_min, x_max].
    """
    candidates: List[float] = []
    scan_x = np.linspace(x_min, x_max, 2500)
    scan_y = evaluate_poly_float(coeffs_desc, scan_x)

    for i in range(len(scan_x) - 1):
        y1 = float(scan_y[i])
        y2 = float(scan_y[i + 1])
        if not (np.isfinite(y1) and np.isfinite(y2)):
            continue
        if abs(y1) < 1e-12:
            candidates.append(float(scan_x[i]))
        elif y1 * y2 < 0:
            candidates.append(_refine_bracket(coeffs_desc, float(scan_x[i]), float(scan_x[i + 1])))

    if len(coeffs_desc) >= 3:
        deriv_coeffs = list(np.polyder(coeffs_desc))
        deriv_y = evaluate_poly_float(deriv_coeffs, scan_x)
        poly_scale = max(1.0, float(np.max(np.abs(scan_y))))
        for i in range(len(scan_x) - 1):
            d1 = float(deriv_y[i])
            d2 = float(deriv_y[i + 1])
            if not (np.isfinite(d1) and np.isfinite(d2)):
                continue
            if d1 * d2 <= 0:
                crit = _refine_bracket(deriv_coeffs, float(scan_x[i]), float(scan_x[i + 1]))
                val_at_crit = abs(float(np.polyval(coeffs_desc, crit)))
                local_scale = max(
                    1.0,
                    sum(abs(c) * (abs(crit) ** (len(coeffs_desc) - 1 - k)) for k, c in enumerate(coeffs_desc)),
                )
                if val_at_crit <= 1e-7 * local_scale and val_at_crit <= 1e-5 * poly_scale:
                    candidates.append(crit)

    candidates.sort()
    unique: List[float] = []
    for r in candidates:
        cleaned = 0.0 if abs(r) < 1e-10 else float(r)
        if not unique or abs(cleaned - unique[-1]) > 1e-4:
            unique.append(cleaned)
    return unique


def compute_graph_and_method(
    parsed: ParsedEquation,
    roots: List[RootRecord],
    *,
    turning_points: Optional[List[dict]] = None,
    x_min: Optional[float] = None,
    x_max: Optional[float] = None,
    num_points: int = 400,
) -> Tuple[dict, dict]:
    """Compute NumPy graph curve, root markers, turning-point markers, and smart scaling."""
    coeffs_desc = dense_coeffs_float(parsed.coeffs, parsed.degree)
    known_real_vals = [r.complex_value.real for r in roots if r.is_real]
    tp_list = turning_points or []
    tp_xs = [float(tp["x"]) for tp in tp_list]

    lo, hi = _choose_interval(known_real_vals, tp_xs, x_min, x_max)
    xs = np.linspace(lo, hi, num_points)
    ys = evaluate_poly_float(coeffs_desc, xs)

    # Smart y-scaling including y=0 and visible turning points without excessive flattening
    finite_ys = ys[np.isfinite(ys)]
    visible_tp_ys = [float(tp["y"]) for tp in tp_list if lo <= float(tp["x"]) <= hi and np.isfinite(tp["y"])]
    if len(finite_ys) > 0:
        q10, q90 = np.percentile(finite_ys, [8, 92])
        anchor_min = min([0.0, float(q10)] + visible_tp_ys)
        anchor_max = max([0.0, float(q90)] + visible_tp_ys)
        spread = max(3.0, anchor_max - anchor_min)
        y_min_sug = anchor_min - 0.16 * spread
        y_max_sug = anchor_max + 0.16 * spread
        y_cap = max(10.0, min(500.0, max(abs(y_min_sug), abs(y_max_sug))))
        y_min_sug = round(max(-y_cap, y_min_sug), 2)
        y_max_sug = round(min(y_cap, y_max_sug), 2)
    else:
        y_min_sug, y_max_sug = -6.0, 6.0

    num_real_roots = find_numerical_real_roots(coeffs_desc, lo, hi)

    root_markers: List[dict] = []
    for r in roots:
        if not r.is_real:
            continue
        rx = 0.0 if abs(r.complex_value.real) < 1e-12 else float(r.complex_value.real)
        ry = float(np.polyval(coeffs_desc, rx))
        ry_clean = 0.0 if abs(ry) < 1e-9 else ry
        if lo <= rx <= hi:
            root_markers.append(
                {
                    "x": rx,
                    "y": ry_clean,
                    "label": format_root_label(r),
                    "source": "exact" if r.is_exact else "numerical",
                    "multiplicity": r.multiplicity,
                    "is_tangent": r.multiplicity % 2 == 0,
                }
            )

    for nr in num_real_roots:
        if not any(abs(nr - m["x"]) < 1e-3 for m in root_markers):
            ry = float(np.polyval(coeffs_desc, nr))
            root_markers.append(
                {
                    "x": nr,
                    "y": 0.0 if abs(ry) < 1e-9 else ry,
                    "label": f"{nr:.6g}",
                    "source": "numerical",
                    "multiplicity": 1,
                    "is_tangent": False,
                }
            )
    root_markers.sort(key=lambda m: m["x"])

    turning_point_markers = [
        {
            "x": float(tp["x"]),
            "y": float(tp["y"]),
            "x_text": tp["x_text"],
            "y_text": tp["y_text"],
            "kind": tp["kind"],
            "label": tp["label"],
        }
        for tp in tp_list
        if lo <= float(tp["x"]) <= hi
    ]

    points = [
        {
            "x": float(x_val),
            "y": float(y_val) if np.isfinite(y_val) else None,
        }
        for x_val, y_val in zip(xs, ys)
    ]

    notes: List[str] = []
    complex_count = sum(r.multiplicity for r in roots if not r.is_real)
    if complex_count > 0:
        notes.append(f"{complex_count} complex root(s) are plotted on the separate Argand plane.")
    outside_real = [rx for rx in known_real_vals if rx < lo or rx > hi]
    if outside_real:
        notes.append(f"{len(outside_real)} real root(s) lie outside [{lo}, {hi}]. Widen the domain to inspect them.")
    if not known_real_vals:
        notes.append("No real roots exist; y = P(x) never crosses the x-axis.")

    graph_data = {
        "equation": f"{parsed.raw_input}" if parsed.has_equals else f"{parsed.raw_input} = 0",
        "latex": f"{format_expr_latex(parsed.expr)} = 0",
        "x_min": lo,
        "x_max": hi,
        "y_min_suggested": y_min_sug,
        "y_max_suggested": y_max_sug,
        "num_points": len(points),
        "points": points,
        "numerical_real_roots": [round(val, 8) for val in num_real_roots],
        "root_markers": root_markers,
        "turning_point_markers": turning_point_markers,
        "notes": notes,
    }

    steps = [
        {
            "step_number": 1,
            "title": "Sample P(x) over auto-scaled interval",
            "property_used": "Numerical function evaluation",
            "operation": f"Compute {len(points)} (x, P(x)) pairs via NumPy",
            "explanation": f"Auto-scaled window [{lo}, {hi}] covers real roots and turning points.",
            "latex": f"y = {format_expr_latex(parsed.expr)}, \\qquad x \\in [{lo},\\, {hi}]",
            "plain_text": f"Suggested y-range: [{y_min_sug}, {y_max_sug}]",
        },
        {
            "step_number": 2,
            "title": "Locate real roots and turning points",
            "property_used": "Sign-change bracketing & derivative analysis",
            "operation": "Refine brackets with SciPy brentq",
            "explanation": f"Detected {len(num_real_roots)} real root(s) and {len(turning_point_markers)} turning point(s) in view.",
            "latex": None,
            "plain_text": (
                "Real roots: " + ", ".join(f"{val:.6g}" for val in num_real_roots)
                if num_real_roots
                else "No real x-intercepts in plotted interval."
            ),
        },
    ]

    method_result = {
        "method": "graphical",
        "title": "Graphical Method",
        "applicable": True,
        "status_note": f"Evaluated {len(points)} points on [{lo}, {hi}]; {len(num_real_roots)} real root(s), {len(turning_point_markers)} turning point(s).",
        "steps": steps,
        "intermediate_results": {
            "interval": [lo, hi],
            "numerical_real_roots": [round(val, 8) for val in num_real_roots],
            "turning_point_count": len(turning_point_markers),
            "complex_root_count": complex_count,
        },
        "roots": [root_record_to_dict(r) for r in roots],
    }

    return graph_data, method_result
