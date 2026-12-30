"""Shared SymPy and numerical helpers for solving, formatting, and pairing roots."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple

import numpy as np
import sympy as sp
from sympy import Rational

from app.utils.parser import X_SYMBOL

REAL_IMAG_TOL = 1e-10
PAIR_MATCH_TOL = 1e-6


@dataclass(frozen=True)
class RootRecord:
    """Internal representation of a single distinct polynomial root and multiplicity."""

    sympy_value: Optional[sp.Expr]  # exact SymPy expression if available
    complex_value: complex  # numerical approximation
    multiplicity: int
    is_exact: bool
    is_real: bool


def expr_to_complex(expr: sp.Expr, precision: int = 50) -> complex:
    """Evaluate a constant SymPy expression to a Python complex float safely."""
    val = complex(sp.N(expr, precision))
    real = 0.0 if abs(val.real) < 1e-14 else float(val.real)
    imag = 0.0 if abs(val.imag) < 1e-14 else float(val.imag)
    return complex(real, imag)


def format_complex_plain(val: complex, digits: int = 6) -> str:
    re = 0.0 if abs(val.real) < 1e-10 else val.real
    im = 0.0 if abs(val.imag) < 1e-10 else val.imag
    if abs(im) < 1e-10:
        return f"{re:.{digits}g}"
    if abs(re) < 1e-10:
        return f"{im:.{digits}g}i"
    sign = "+" if im >= 0 else "-"
    return f"{re:.{digits}g} {sign} {abs(im):.{digits}g}i"


def format_complex_latex(val: complex, digits: int = 6) -> str:
    return format_complex_plain(val, digits=digits)


def is_complex_real(val: complex, tol: float = REAL_IMAG_TOL) -> bool:
    return abs(val.imag) <= tol * max(1.0, abs(val.real))


def merge_root_records(records: List[RootRecord], tol: float = 1e-6) -> List[RootRecord]:
    """Combine identical roots (exact equality first, then close numerical proximity)."""
    merged: List[RootRecord] = []

    for rec in records:
        matched_idx: Optional[int] = None
        for idx, existing in enumerate(merged):
            if rec.is_exact and existing.is_exact and rec.sympy_value is not None and existing.sympy_value is not None:
                try:
                    if sp.simplify(rec.sympy_value - existing.sympy_value) == 0:
                        matched_idx = idx
                        break
                except Exception:
                    pass
            if abs(rec.complex_value - existing.complex_value) <= tol * max(
                1.0, abs(existing.complex_value)
            ):
                matched_idx = idx
                break

        if matched_idx is None:
            merged.append(rec)
        else:
            ex = merged[matched_idx]
            keep_exact = ex.is_exact or rec.is_exact
            sym_val = ex.sympy_value if ex.is_exact else rec.sympy_value
            c_val = ex.complex_value if ex.is_exact else rec.complex_value
            merged[matched_idx] = RootRecord(
                sympy_value=sym_val,
                complex_value=c_val,
                multiplicity=ex.multiplicity + rec.multiplicity,
                is_exact=keep_exact,
                is_real=is_complex_real(c_val),
            )

    # Sort deterministically: real roots ascending first, then complex by (real, imag)
    def sort_key(r: RootRecord) -> Tuple[int, float, float]:
        if r.is_real:
            return (0, round(r.complex_value.real, 10), 0.0)
        return (1, round(r.complex_value.real, 10), round(r.complex_value.imag, 10))

    return sorted(merged, key=sort_key)


def solve_univariate_poly(expr: sp.Expr, var: sp.Symbol = X_SYMBOL) -> List[RootRecord]:
    """Solve a univariate polynomial in `var`, preferring exact SymPy roots
    and falling back to numerical roots only when closed-form radicals do not exist.
    """
    poly = sp.Poly(sp.expand(expr), var)
    deg = poly.degree()
    if deg <= 0:
        return []

    records: List[RootRecord] = []

    # Try exact roots via factor_list so each factor resolves independently
    _, factors = sp.factor_list(sp.expand(expr), var)
    for factor_expr, mult in factors:
        f_poly = sp.Poly(factor_expr, var)
        f_deg = f_poly.degree()
        if f_deg <= 0:
            continue

        # Attempt exact symbolic solve only for degree <= 4 (or clean binomials/biquadratics)
        exact_dict: Dict[sp.Expr, int] = {}
        try:
            if f_deg <= 4 or _is_simple_power_binomial(f_poly):
                exact_dict = sp.roots(f_poly, var, multiple=False)
                # Verify we got all roots accounting for multiplicity
                if sum(exact_dict.values()) != f_deg:
                    exact_dict = {}
        except Exception:
            exact_dict = {}

        if exact_dict:
            for r_expr, r_mult in exact_dict.items():
                simplified = sp.simplify(r_expr)
                c_val = expr_to_complex(simplified)
                records.append(
                    RootRecord(
                        sympy_value=simplified,
                        complex_value=c_val,
                        multiplicity=int(r_mult * mult),
                        is_exact=True,
                        is_real=is_complex_real(c_val),
                    )
                )
        else:
            # Numerical fallback using SymPy high-precision nroots (fallback to numpy.roots)
            approx_roots: List[complex] = []
            try:
                raw_nroots = f_poly.nroots(n=25, maxsteps=100)
                approx_roots = [complex(r) for r in raw_nroots]
            except Exception:
                coeffs_float = [complex(c.evalf()) for c in f_poly.all_coeffs()]
                approx_roots = [complex(r) for r in np.roots(coeffs_float)]

            factor_records = [
                RootRecord(
                    sympy_value=None,
                    complex_value=complex(
                        0.0 if abs(z.real) < 1e-12 else z.real,
                        0.0 if abs(z.imag) < 1e-12 else z.imag,
                    ),
                    multiplicity=int(mult),
                    is_exact=False,
                    is_real=is_complex_real(z),
                )
                for z in approx_roots
            ]
            records.extend(merge_root_records(factor_records, tol=1e-6))

    return merge_root_records(records, tol=1e-6)


def _is_simple_power_binomial(poly: sp.Poly) -> bool:
    """True for polynomials of the form a*x^n + b or quadratic in x^k (e.g. x^6 - 7x^3 + 1)."""
    terms = poly.terms()
    if len(terms) <= 2:
        return True
    if len(terms) == 3:
        powers = sorted(t[0][0] for t in terms)
        if powers[0] == 0 and powers[2] == 2 * powers[1]:
            return True
    return False


def root_record_to_dict(rec: RootRecord) -> dict:
    """Serialize a RootRecord to a JSON-friendly dict matching RootItem schema."""
    exact_text = None
    exact_latex = None
    if rec.is_exact and rec.sympy_value is not None:
        exact_text = str(rec.sympy_value).replace("**", "^").replace("I", "i")
        exact_latex = sp.latex(rec.sympy_value).replace("\\mathrm{i}", "i")

    approx_text = format_complex_plain(rec.complex_value, digits=8)
    real_val = 0.0 if abs(rec.complex_value.real) < 1e-12 else float(rec.complex_value.real)
    imag_val = 0.0 if abs(rec.complex_value.imag) < 1e-12 else float(rec.complex_value.imag)
    modulus = float(abs(rec.complex_value))

    return {
        "exact_text": exact_text,
        "exact_latex": exact_latex,
        "approx_real": real_val,
        "approx_imag": imag_val,
        "approx_text": approx_text,
        "multiplicity": rec.multiplicity,
        "is_exact": rec.is_exact,
        "is_real": rec.is_real,
        "modulus": modulus,
        "is_unit_circle": abs(modulus - 1.0) <= 1e-6,
    }


def chebyshev_sum_in_y(k: int, y_sym: sp.Symbol) -> sp.Expr:
    """Return exact polynomial in y = x + 1/x equal to x^k + x^(-k).

    Uses recurrence S_0 = 2, S_1 = y, S_k = y * S_{k-1} - S_{k-2}.
    """
    if k == 0:
        return sp.Integer(2)
    if k == 1:
        return y_sym
    s_prev2 = sp.Integer(2)
    s_prev1 = y_sym
    for _ in range(2, k + 1):
        s_curr = sp.expand(y_sym * s_prev1 - s_prev2)
        s_prev2, s_prev1 = s_prev1, s_curr
    return s_prev1


def compute_reciprocal_pairs(roots: List[RootRecord], is_sym_poly: bool) -> List[dict]:
    """Group roots into reciprocal pairs (r, 1/r), accounting for multiplicity."""
    # Expand each root by multiplicity so repeated self-reciprocal roots pair cleanly
    expanded: List[RootRecord] = []
    for rec in roots:
        for _ in range(rec.multiplicity):
            expanded.append(
                RootRecord(
                    sympy_value=rec.sympy_value,
                    complex_value=rec.complex_value,
                    multiplicity=1,
                    is_exact=rec.is_exact,
                    is_real=rec.is_real,
                )
            )

    used = [False] * len(expanded)
    pairs: List[dict] = []

    for i, r1 in enumerate(expanded):
        if used[i]:
            continue
        z1 = r1.complex_value
        if abs(z1) <= 1e-10:
            used[i] = True
            pairs.append(
                {
                    "root_1": format_root_label(r1),
                    "root_1_latex": format_root_latex(r1),
                    "root_2": None,
                    "root_2_latex": None,
                    "relationship": "zero_root",
                    "product_approx": "undefined (r = 0)",
                    "sum_y": None,
                    "explanation": "x = 0 has no finite reciprocal 1/x.",
                }
            )
            continue

        # Check self-reciprocal roots (+1 or -1)
        if abs(z1 - 1.0) <= PAIR_MATCH_TOL:
            used[i] = True
            pairs.append(
                {
                    "root_1": "1",
                    "root_1_latex": "1",
                    "root_2": "1",
                    "root_2_latex": "1",
                    "relationship": "self_reciprocal_1",
                    "product_approx": "1",
                    "sum_y": "2",
                    "explanation": "Self-reciprocal root: 1/1 = 1, giving y = x + 1/x = 2.",
                }
            )
            continue

        if abs(z1 + 1.0) <= PAIR_MATCH_TOL:
            used[i] = True
            pairs.append(
                {
                    "root_1": "-1",
                    "root_1_latex": "-1",
                    "root_2": "-1",
                    "root_2_latex": "-1",
                    "relationship": "self_reciprocal_neg1",
                    "product_approx": "1",
                    "sum_y": "-2",
                    "explanation": "Self-reciprocal root: 1/(-1) = -1, giving y = x + 1/x = -2.",
                }
            )
            continue

        inv_z1 = 1.0 / z1
        partner_idx: Optional[int] = None
        best_dist = float("inf")
        for j in range(i + 1, len(expanded)):
            if used[j]:
                continue
            dist = abs(expanded[j].complex_value - inv_z1)
            tol = PAIR_MATCH_TOL * max(1.0, abs(inv_z1))
            if dist <= tol and dist < best_dist:
                best_dist = dist
                partner_idx = j

        used[i] = True
        if partner_idx is not None:
            r2 = expanded[partner_idx]
            used[partner_idx] = True
            z2 = r2.complex_value
            prod = z1 * z2
            sum_y = z1 + z2
            on_unit_circle = abs(abs(z1) - 1.0) <= 1e-5
            if r1.is_real and r2.is_real:
                rel = "real_reciprocal_pair"
                expl = "Real reciprocal pair satisfying r · (1/r) = 1."
            elif on_unit_circle:
                rel = "unit_circle_conjugate_pair"
                expl = "Complex conjugate pair on the unit circle (|r| = 1), so 1/r = r̄."
            else:
                rel = "complex_reciprocal_pair"
                expl = "Complex reciprocal pair satisfying r · (1/r) = 1."

            sum_y_str = format_complex_plain(sum_y, digits=6)
            if r1.is_exact and r2.is_exact and r1.sympy_value is not None and r2.sympy_value is not None:
                try:
                    exact_sum = sp.simplify(r1.sympy_value + r2.sympy_value)
                    sum_y_str = str(exact_sum).replace("**", "^").replace("I", "i")
                except Exception:
                    pass

            pairs.append(
                {
                    "root_1": format_root_label(r1),
                    "root_1_latex": format_root_latex(r1),
                    "root_2": format_root_label(r2),
                    "root_2_latex": format_root_latex(r2),
                    "relationship": rel,
                    "product_approx": format_complex_plain(prod, digits=6),
                    "sum_y": sum_y_str,
                    "explanation": expl,
                }
            )
        else:
            pairs.append(
                {
                    "root_1": format_root_label(r1),
                    "root_1_latex": format_root_latex(r1),
                    "root_2": None,
                    "root_2_latex": None,
                    "relationship": "unpaired_root",
                    "product_approx": None,
                    "sum_y": None,
                    "explanation": (
                        "No reciprocal partner exists in this polynomial's root set."
                        if not is_sym_poly
                        else "Numerical tolerance prevented matching partner."
                    ),
                }
            )

    return pairs


def format_root_label(rec: RootRecord) -> str:
    if rec.is_exact and rec.sympy_value is not None:
        return str(rec.sympy_value).replace("**", "^").replace("I", "i")
    return format_complex_plain(rec.complex_value, digits=6)


def format_root_latex(rec: RootRecord) -> str:
    if rec.is_exact and rec.sympy_value is not None:
        return sp.latex(rec.sympy_value).replace("\\mathrm{i}", "i")
    return format_complex_latex(rec.complex_value, digits=6)


def evaluate_poly_float(coeffs_desc: List[float], x_vals: np.ndarray) -> np.ndarray:
    """Evaluate polynomial with descending float coefficients via NumPy."""
    return np.polyval(coeffs_desc, x_vals)


def dense_coeffs_float(coeffs: Dict[int, Rational], degree: int) -> List[float]:
    return [float(coeffs.get(p, Rational(0))) for p in range(degree, -1, -1)]
