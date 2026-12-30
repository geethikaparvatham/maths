"""FastAPI application entry point for Reciprocal Equations Solver."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.routes import equations, health
from app.utils.parser import EquationParseError

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Backend API for parsing, analyzing, solving, verifying, and generating "
        "graph data for reciprocal and anti-reciprocal polynomial equations."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.exception_handler(EquationParseError)
async def equation_parse_exception_handler(
    _request: Request, exc: EquationParseError
) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "detail": {
                "message": exc.message,
                "position": exc.position,
                "hint": exc.hint,
            }
        },
    )


app.include_router(health.router, prefix=settings.api_prefix)
app.include_router(equations.router, prefix=settings.api_prefix)


@app.get("/", tags=["Root"])
def read_root() -> dict[str, str]:
    """Return basic API metadata and links to interactive docs."""
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "health": f"{settings.api_prefix}/health",
        "analyze": f"{settings.api_prefix}/equations/analyze",
        "solve": f"{settings.api_prefix}/equations/solve",
        "verify": f"{settings.api_prefix}/equations/verify",
        "graph": f"{settings.api_prefix}/equations/graph",
        "graph_analysis": f"{settings.api_prefix}/equations/graph-analysis",
        "docs": "/docs",
    }
