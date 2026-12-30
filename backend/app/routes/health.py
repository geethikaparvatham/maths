"""Health-check endpoint to verify backend and math library availability."""

from fastapi import APIRouter
import numpy as np
import scipy
import sympy as sp

from app.config import settings
from app.schemas.health import HealthResponse, MathEngineVersions

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    """Return service status and installed math engine versions."""
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        environment=settings.app_env,
        version=settings.app_version,
        engines=MathEngineVersions(
            sympy=sp.__version__,
            numpy=np.__version__,
            scipy=scipy.__version__,
        ),
    )
