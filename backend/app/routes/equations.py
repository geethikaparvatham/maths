"""REST API endpoints for analyzing, solving, verifying, graphing, and graph-analyzing equations."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.equations import (
    AnalyzeResponse,
    EquationRequest,
    GraphAnalysisResponse,
    GraphData,
    GraphRequest,
    SolveRequest,
    SolveResponse,
    VerifyRequest,
    VerifyResponse,
)
from app.services.equation_service import (
    analyze_equation_service,
    graph_analysis_service,
    graph_equation_service,
    solve_equation_service,
    verify_equation_service,
)
from app.utils.parser import EquationParseError

router = APIRouter(prefix="/equations", tags=["Equations"])


def _handle_parse_error(exc: EquationParseError) -> HTTPException:
    detail = {
        "message": exc.message,
        "position": exc.position,
        "hint": exc.hint,
    }
    return HTTPException(status_code=422, detail=detail)


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_equation_endpoint(payload: EquationRequest) -> AnalyzeResponse:
    """Parse, normalize, and classify polynomial degree, structure, and symmetry."""
    try:
        return AnalyzeResponse(**analyze_equation_service(payload.equation))
    except EquationParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/solve", response_model=SolveResponse)
def solve_equation_endpoint(payload: SolveRequest) -> SolveResponse:
    """Analyze, solve across all modular methods, verify roots, plot, and run graph analysis."""
    try:
        return SolveResponse(**solve_equation_service(payload.equation, method=payload.method))
    except EquationParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/verify", response_model=VerifyResponse)
def verify_equation_endpoint(payload: VerifyRequest) -> VerifyResponse:
    """Substitute computed or candidate roots back into P(x) and report residuals."""
    try:
        return VerifyResponse(
            **verify_equation_service(payload.equation, candidate_roots=payload.roots)
        )
    except EquationParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/graph", response_model=GraphData)
def graph_equation_endpoint(payload: GraphRequest) -> GraphData:
    """Evaluate polynomial coordinates numerically and locate real roots & turning points."""
    try:
        return GraphData(
            **graph_equation_service(
                payload.equation,
                x_min=payload.x_min,
                x_max=payload.x_max,
                num_points=payload.num_points,
            )
        )
    except EquationParseError as exc:
        raise _handle_parse_error(exc) from exc


@router.post("/graph-analysis", response_model=GraphAnalysisResponse)
def graph_analysis_endpoint(payload: EquationRequest) -> GraphAnalysisResponse:
    """Compute P'(x), P''(x), intercepts, turning points, intervals, symmetry, and end behaviour."""
    try:
        return GraphAnalysisResponse(**graph_analysis_service(payload.equation))
    except EquationParseError as exc:
        raise _handle_parse_error(exc) from exc
