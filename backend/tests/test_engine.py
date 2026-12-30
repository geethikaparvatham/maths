"""Comprehensive verification suite for Smart Equation Solver & Graph Analyzer."""

from __future__ import annotations

import unittest

from app.services.equation_service import (
    analyze_equation_service,
    graph_analysis_service,
    graph_equation_service,
    solve_equation_service,
    verify_equation_service,
)
from app.utils.parser import EquationParseError


class TestSmartEquationEngine(unittest.TestCase):
    def test_phase14_all_eight_equations(self) -> None:
        cases = [
            # (equation, recip_cls, sub_app, func_sym, expected_real_count, expected_complex_count)
            ("x^2 - 5x + 6 = 0", "neither", False, "neither", 2, 0),
            ("x^3 - 6x^2 + 11x - 6 = 0", "neither", False, "neither", 3, 0),
            ("x^4 - 5x^2 + 4 = 0", "neither", False, "even", 4, 0),
            ("x^4 + 3x^3 + 3x + 1 = 0", "reciprocal", True, "neither", 2, 2),
            ("x^6 - 7x^3 + 1 = 0", "reciprocal", True, "neither", 2, 4),
            ("x^4 + 1 = 0", "reciprocal", True, "even", 0, 4),
            ("x^4 - 2x^3 + 2x - 1 = 0", "anti_reciprocal", True, "neither", 2, 0),
            ("x^5 - 1 = 0", "anti_reciprocal", True, "neither", 1, 4),
        ]

        for eq, recip_cls, sub_app, func_sym, exp_real, exp_cplx in cases:
            with self.subTest(equation=eq):
                res = solve_equation_service(eq)
                sym = res["analysis"]["symmetry"]
                ga = res["graph_analysis"]
                ver = res["verification"]

                self.assertEqual(sym["classification"], recip_cls)
                self.assertEqual(res["all_methods"]["substitution"]["applicable"], sub_app)
                self.assertTrue(res["all_methods"]["factorization"]["applicable"])
                self.assertTrue(res["all_methods"]["numerical"]["applicable"])
                self.assertEqual(ga["symmetry"], func_sym)

                deg = res["analysis"]["degree"]
                self.assertEqual(sum(r["multiplicity"] for r in res["roots"]), deg)
                self.assertEqual(ga["distinct_real_root_count"], exp_real)
                self.assertEqual(ga["complex_root_count"], exp_cplx)

                self.assertTrue(ver["all_verified"], f"Verification failed: {ver}")
                self.assertTrue(ver["vieta_product_verified"], f"Vieta failed: {ver}")
                if sub_app:
                    self.assertTrue(ver["reciprocal_pairing_verified"])

                # Numerical solver returns full root count with multiplicity
                num_mult = sum(r["multiplicity"] for r in res["all_methods"]["numerical"]["roots"])
                self.assertEqual(num_mult, deg)

                # Graph points & turning points populated
                self.assertEqual(len(res["graph"]["points"]), 400)

    def test_graph_analysis_derivatives_and_extrema(self) -> None:
        # Quadratic: minimum at (2.5, -0.25)
        q = graph_analysis_service("x^2 - 5x + 6 = 0")
        self.assertEqual(len(q["local_minima"]), 1)
        self.assertEqual(len(q["local_maxima"]), 0)
        self.assertAlmostEqual(q["local_minima"][0]["x"], 2.5, places=6)
        self.assertAlmostEqual(q["local_minima"][0]["y"], -0.25, places=6)
        self.assertAlmostEqual(q["y_intercept"]["y"], 6.0, places=6)
        self.assertEqual(q["end_behaviour"]["as_x_to_neg_inf"], "+∞")
        self.assertEqual(q["end_behaviour"]["as_x_to_pos_inf"], "+∞")

        # Cubic: 1 local max, 1 local min, 1 inflection at x = 2
        c = graph_analysis_service("x^3 - 6x^2 + 11x - 6 = 0")
        self.assertEqual(len(c["local_maxima"]), 1)
        self.assertEqual(len(c["local_minima"]), 1)
        self.assertEqual(len(c["inflection_points"]), 1)
        self.assertAlmostEqual(c["inflection_points"][0]["x"], 2.0, places=6)
        self.assertEqual(c["end_behaviour"]["as_x_to_neg_inf"], "-∞")
        self.assertEqual(c["end_behaviour"]["as_x_to_pos_inf"], "+∞")

        # Higher-order test: x^4 = 0 has P''(0) = 0, still local minimum!
        x4 = graph_analysis_service("x^4 = 0")
        self.assertEqual(len(x4["local_minima"]), 1)
        self.assertAlmostEqual(x4["local_minima"][0]["x"], 0.0, places=6)
        self.assertEqual(x4["symmetry"], "even")

        # Higher-order test: x^3 = 0 has stationary inflection at (0, 0)!
        x3 = graph_analysis_service("x^3 = 0")
        self.assertEqual(len(x3["stationary_inflections"]), 1)
        self.assertAlmostEqual(x3["stationary_inflections"][0]["x"], 0.0, places=6)
        self.assertEqual(x3["symmetry"], "odd")

        # Repeated root anti-reciprocal: x^4 - 2x^3 + 2x - 1 = (x - 1)^3(x + 1)
        rep = solve_equation_service("x^4 - 2x^3 + 2x - 1 = 0")
        root_one = [r for r in rep["roots"] if abs(r["approx_real"] - 1.0) < 1e-6][0]
        self.assertEqual(root_one["multiplicity"], 3)
        self.assertEqual(len(rep["graph_analysis"]["stationary_inflections"]), 1)

    def test_extra_reciprocal_and_decimal_equations(self) -> None:
        extras = [
            "2x^4 - 5x^2 + 2 = 0",
            "6x^4 - 35x^3 + 62x^2 - 35x + 6 = 0",
            "0.5x^4 - 2.5x^3 + 3x^2 - 2.5x + 0.5 = 0",
            "1/2 x^4 - 5/4 x^2 + 1/2 = 0",
            "2x - 6 = 0",
            "x^4 - x^2 = 0",
        ]
        for eq in extras:
            with self.subTest(equation=eq):
                res = solve_equation_service(eq)
                self.assertTrue(res["verification"]["all_verified"])
                self.assertTrue(res["verification"]["vieta_product_verified"])

    def test_candidate_root_verification(self) -> None:
        ok = verify_equation_service("6x^4 - 35x^3 + 62x^2 - 35x + 6 = 0", ["1/3", "1/2", "2", "3"])
        self.assertTrue(ok["verification"]["all_verified"])
        mixed = verify_equation_service("x^4 - 5x^2 + 4 = 0", ["1", "3"])
        self.assertEqual(mixed["verification"]["verified_count"], 1)
        self.assertEqual(mixed["verification"]["failed_count"], 1)

    def test_invalid_inputs_rejected(self) -> None:
        for bad in ["", "   ", "0", "0 = 0", "5 = 0", "sin(x) = 0", "1/x + x = 0", "x^25 - 1 = 0", "x + y = 0"]:
            with self.subTest(bad=bad):
                with self.assertRaises(EquationParseError):
                    analyze_equation_service(bad)

    def test_tangent_root_and_turning_points_in_graph(self) -> None:
        g = graph_equation_service("2x^4 - 9x^3 + 14x^2 - 9x + 2 = 0", x_min=0, x_max=3, num_points=200)
        self.assertEqual(len(g["points"]), 200)
        self.assertEqual(len(g["numerical_real_roots"]), 3)
        self.assertTrue(len(g["turning_point_markers"]) >= 3)


if __name__ == "__main__":
    unittest.main(verbosity=2)
