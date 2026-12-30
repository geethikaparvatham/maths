"""Schemas for the backend health-check endpoint."""

from pydantic import BaseModel


class MathEngineVersions(BaseModel):
    """Installed versions of core Python mathematical libraries."""

    sympy: str
    numpy: str
    scipy: str


class HealthResponse(BaseModel):
    """Response payload returned by GET /api/health."""

    status: str
    service: str
    environment: str
    version: str
    engines: MathEngineVersions
