"""Application service orchestrating parsing, analysis, solving, verification,
graph generation, and derivative-based graph analysis.
"""

from __future__ import annotations

from typing import List, Optional

from app.solvers.analyzer import analyze_equation
from app.solvers.factorization_solver import solve_by_factorization
from app.solvers.graph_analyzer import analyze_graph_properties
from app.solvers.graphical_solver import compute_graph_and_method
from app.solvers.numerical_solver import solve_numerically
from app.solvers.substitution_solver import solve_by_substitution
from app.solvers.symmetrical_solver import solve_by_symmetrical
from app.solvers.verifier import parse_candidate_root, verify_roots
from app.utils.math_helpers import (
    compute_reciprocal_pairs,
    root_record_to_dict,
    solve_univariate_poly,
)
from app.utils.parser import EquationParseError, format_expr_latex, parse_polynomial_equation


def analyze_equation_service(equation: str) -> dict:
    parsed = parse_polynomial_equation(equation)
    return analyze_equation(parsed)


def solve_equation_service(equation: str, method: str = "auto") -> dict:
    parsed = parse_polynomial_equation(equation)
    analysis = analyze_equation(parsed)

    canonical_roots = solve_univariate_poly(parsed.expr)
    is_sym_poly = (
        analysis["symmetry"]["is_reciprocal"]
        or analysis["symmetry"]["is_anti_reciprocal"]
    )
    reciprocal_pairs = compute_reciprocal_pairs(canonical_roots, is_sym_poly=is_sym_poly)

    # Execute all modular solving methods cleanly
    fact_res = solve_by_factorization(parsed)
    sub_res = solve_by_substitution(parsed, analysis)
    sym_res = solve_by_symmetrical(parsed, analysis, sub_res)
    num_res = solve_numerically(parsed)

    # Run derivative-based graph analysis BEFORE scaling graph so turning points stay visible
    graph_analysis = analyze_graph_properties(parsed, canonical_roots)
    graph_data, graph_res = compute_graph_and_method(
        parsed,
        canonical_roots,
        turning_points=graph_analysis["turning_points"],
    )

    all_methods = {
        "factorization": fact_res,
        "substitution": sub_res,
        "symmetrical": sym_res,
        "numerical": num_res,
        "graphical": graph_res,
    }

    selected_name = analysis["recommended_method"] if method == "auto" else method
    if selected_name not in all_methods:
        selected_name = analysis["recommended_method"]

    verification = verify_roots(
        parsed,
        canonical_roots,
        is_sym_poly=is_sym_poly,
        identity_passed=True if is_sym_poly else None,
    )

    return {
        "analysis": analysis,
        "selected_method": selected_name,
        "selected_result": all_methods[selected_name],
        "all_methods": all_methods,
        "roots": [root_record_to_dict(r) for r in canonical_roots],
        "reciprocal_pairs": reciprocal_pairs,
        "verification": verification,
        "graph": graph_data,
        "graph_analysis": graph_analysis,
    }


def verify_equation_service(equation: str, candidate_roots: Optional[List[str]] = None) -> dict:
    parsed = parse_polynomial_equation(equation)
    analysis = analyze_equation(parsed)
    is_sym_poly = (
        analysis["symmetry"]["is_reciprocal"]
        or analysis["symmetry"]["is_anti_reciprocal"]
    )

    if candidate_roots is not None:
        if len(candidate_roots) == 0:
            raise EquationParseError(
                "Provide at least one candidate root or omit 'roots' to verify automatically."
            )
        roots = [parse_candidate_root(r) for r in candidate_roots]
    else:
        roots = solve_univariate_poly(parsed.expr)

    verification = verify_roots(
        parsed,
        roots,
        is_sym_poly=is_sym_poly,
        identity_passed=True if is_sym_poly else None,
    )

    return {
        "equation": analysis["normalized_equation"],
        "latex": f"{format_expr_latex(parsed.expr)} = 0",
        "degree": parsed.degree,
        "verification": verification,
    }


def graph_equation_service(
    equation: str,
    *,
    x_min: Optional[float] = None,
    x_max: Optional[float] = None,
    num_points: int = 400,
) -> dict:
    if (x_min is not None) != (x_max is not None):
        raise EquationParseError(
            "Provide both 'x_min' and 'x_max' together, or omit both for auto-scaling."
        )
    if x_min is not None and x_max is not None:
        if x_min >= x_max:
            raise EquationParseError("'x_min' must be strictly less than 'x_max'.")
        if x_max - x_min > 500:
            raise EquationParseError("Requested plotting interval width cannot exceed 500.")

    parsed = parse_polynomial_equation(equation)
    canonical_roots = solve_univariate_poly(parsed.expr)
    ga = analyze_graph_properties(parsed, canonical_roots)
    graph_data, _ = compute_graph_and_method(
        parsed,
        canonical_roots,
        turning_points=ga["turning_points"],
        x_min=x_min,
        x_max=x_max,
        num_points=num_points,
    )
    return graph_data


def graph_analysis_service(equation: str) -> dict:
    parsed = parse_polynomial_equation(equation)
    canonical_roots = solve_univariate_poly(parsed.expr)
    return analyze_graph_properties(parsed, canonical_roots)
