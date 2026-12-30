"""Pydantic request and response schemas for Smart Equation Solver & Graph Analyzer API."""

from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, Field

SolveMethodName = Literal[
    "auto",
    "factorization",
    "substitution",
    "symmetrical",
    "numerical",
    "graphical",
]


# --- Request Schemas ---


class EquationRequest(BaseModel):
    equation: str = Field(
        ...,
        min_length=1,
        max_length=300,
        description="Polynomial equation in x (e.g., 'x^4 - 5x^2 + 4 = 0').",
    )


class SolveRequest(EquationRequest):
    method: SolveMethodName = Field(
        default="auto",
        description="Solving strategy to return prominently alongside all method details.",
    )


class VerifyRequest(EquationRequest):
    roots: Optional[List[str]] = Field(
        default=None,
        description="Optional list of candidate root strings to verify. If omitted, verifies computed roots.",
    )


class GraphRequest(EquationRequest):
    x_min: Optional[float] = Field(default=None, description="Optional lower bound of x interval.")
    x_max: Optional[float] = Field(default=None, description="Optional upper bound of x interval.")
    num_points: int = Field(default=400, ge=50, le=2000, description="Number of sampled points.")


# --- Shared Sub-Schemas ---


class CoefficientTerm(BaseModel):
    power: int
    numerator: str
    denominator: str
    text: str
    decimal: float


class SymmetryInfo(BaseModel):
    classification: Literal["reciprocal", "anti_reciprocal", "neither"]
    label: str
    is_reciprocal: bool
    is_anti_reciprocal: bool
    parity: Literal["even", "odd"]
    condition_latex: str
    identity_check_latex: str
    matching_pairs: List[str]
    violating_pairs: List[str]
    mandatory_factors: List[str]
    mandatory_roots: List[str]
    has_zero_root: bool
    zero_root_multiplicity: int
    middle_term_is_zero: Optional[bool]
    explanation: str


class AnalyzeResponse(BaseModel):
    raw_input: str
    normalized_equation: str
    normalized_expression: str
    latex: str
    degree: int
    polynomial_structure: str
    leading_coefficient: str
    constant_term: str
    coefficients: List[CoefficientTerm]
    dense_coefficients: List[str]
    missing_powers: List[int]
    warnings: List[str]
    symmetry: SymmetryInfo
    applicable_methods: List[str]
    recommended_method: str


class SolutionStep(BaseModel):
    step_number: int
    title: str
    property_used: Optional[str] = None
    operation: Optional[str] = None
    explanation: str
    latex: Optional[str] = None
    plain_text: Optional[str] = None


class FactorInfo(BaseModel):
    factor_text: str
    factor_latex: str
    multiplicity: int
    degree: int
    roots_text: List[str]


class RootItem(BaseModel):
    exact_text: Optional[str]
    exact_latex: Optional[str]
    approx_real: float
    approx_imag: float
    approx_text: str
    multiplicity: int
    is_exact: bool
    is_real: bool
    modulus: float
    is_unit_circle: bool


class ReciprocalPair(BaseModel):
    root_1: str
    root_1_latex: str
    root_2: Optional[str]
    root_2_latex: Optional[str]
    relationship: str
    product_approx: Optional[str]
    sum_y: Optional[str]
    explanation: str


class VerificationItem(BaseModel):
    root_text: str
    root_latex: str
    multiplicity: int
    is_exact: bool
    substitution_text: str
    substitution_latex: str
    residual_real: float
    residual_imag: float
    residual_abs: float
    exact_zero: Optional[bool]
    tolerance: float
    status: Literal["verified_exact", "verified_approx", "failed"]


class VerificationSummary(BaseModel):
    all_verified: bool
    total_roots_checked: int
    verified_count: int
    failed_count: int
    identity_check_passed: Optional[bool]
    reciprocal_pairing_verified: Optional[bool]
    vieta_product_expected: str
    vieta_product_actual: str
    vieta_residual: float
    vieta_product_verified: bool
    items: List[VerificationItem]


class GraphPoint(BaseModel):
    x: float
    y: Optional[float]


class GraphRootMarker(BaseModel):
    x: float
    y: float
    label: str
    source: Literal["exact", "numerical"]
    multiplicity: int
    is_tangent: bool


class TurningPointMarker(BaseModel):
    x: float
    y: float
    x_text: str
    y_text: str
    kind: Literal["local_maximum", "local_minimum", "stationary_inflection"]
    label: str


class GraphData(BaseModel):
    equation: str
    latex: str
    x_min: float
    x_max: float
    y_min_suggested: float
    y_max_suggested: float
    num_points: int
    points: List[GraphPoint]
    numerical_real_roots: List[float]
    root_markers: List[GraphRootMarker]
    turning_point_markers: List[TurningPointMarker] = Field(default_factory=list)
    notes: List[str]


class XInterceptItem(BaseModel):
    x: float
    y: float
    label: str
    latex: str
    multiplicity: int
    behavior: str


class YInterceptItem(BaseModel):
    x: float
    y: float
    exact_text: str
    latex: str


class TurningPointDetail(BaseModel):
    x: float
    y: float
    x_text: str
    y_text: str
    kind: Literal["local_maximum", "local_minimum", "stationary_inflection"]
    label: str
    reason: str
    is_exact: bool


class InflectionPointItem(BaseModel):
    x: float
    y: float
    x_text: str
    y_text: str
    concavity_change: str


class IntervalItem(BaseModel):
    start: Optional[float]
    end: Optional[float]
    text: str
    latex: str


class EndBehaviourInfo(BaseModel):
    as_x_to_neg_inf: str
    as_x_to_pos_inf: str
    summary: str
    latex: str


class GraphAnalysisResponse(BaseModel):
    first_derivative_text: str
    first_derivative_latex: str
    second_derivative_text: str
    second_derivative_latex: str
    x_intercepts: List[XInterceptItem]
    y_intercept: YInterceptItem
    turning_points: List[TurningPointDetail]
    local_maxima: List[TurningPointDetail]
    local_minima: List[TurningPointDetail]
    stationary_inflections: List[TurningPointDetail]
    inflection_points: List[InflectionPointItem]
    increasing_intervals: List[IntervalItem]
    decreasing_intervals: List[IntervalItem]
    positive_intervals: List[IntervalItem]
    negative_intervals: List[IntervalItem]
    symmetry: Literal["even", "odd", "neither"]
    symmetry_label: str
    symmetry_latex: str
    end_behaviour: EndBehaviourInfo
    distinct_real_root_count: int
    total_real_root_count: int
    complex_root_count: int


class MethodResult(BaseModel):
    method: Literal["factorization", "substitution", "symmetrical", "numerical", "graphical"]
    title: str
    applicable: bool
    status_note: str
    steps: List[SolutionStep]
    intermediate_results: dict = Field(default_factory=dict)
    factors: List[FactorInfo] = Field(default_factory=list)
    reduced_equation_text: Optional[str] = None
    reduced_equation_latex: Optional[str] = None
    y_roots: List[RootItem] = Field(default_factory=list)
    reciprocal_pairs: List[ReciprocalPair] = Field(default_factory=list)
    roots: List[RootItem] = Field(default_factory=list)


class SolveResponse(BaseModel):
    analysis: AnalyzeResponse
    selected_method: str
    selected_result: MethodResult
    all_methods: dict[str, MethodResult]
    roots: List[RootItem]
    reciprocal_pairs: List[ReciprocalPair]
    verification: VerificationSummary
    graph: GraphData
    graph_analysis: GraphAnalysisResponse


class VerifyResponse(BaseModel):
    equation: str
    latex: str
    degree: int
    verification: VerificationSummary
