import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.config import get_settings
from app.api.v1.router import api_router
from app.logging_config import setup_logging, log_request

# Colored logs to stderr so they show in docker logs / terminal
setup_logging(level=logging.INFO, use_color=True)
logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Log every request with method, path, status code and duration. Colored."""

    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        try:
            response = await call_next(request)
            status_code = response.status_code
        except Exception:
            status_code = 500
            line = log_request(request.method, request.url.path, status_code)
            duration_ms = (time.perf_counter() - start) * 1000
            logger.info("%s  %sms", line, round(duration_ms))
            raise
        duration_ms = (time.perf_counter() - start) * 1000
        line = log_request(request.method, request.url.path, status_code)
        logger.info("%s  %sms", line, round(duration_ms))
        return response


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Zintli FastAPI backend")
    try:
        from app.db.seed_roles import ensure_default_system_roles
        ensure_default_system_roles()
    except Exception as e:
        logger.warning("Seed roles skipped or failed (table may not exist yet): %s", e)
    yield
    logger.info("Shutting down Zintli FastAPI backend")


app = FastAPI(
    title="Zintli API",
    description="Food service management API",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

settings = get_settings()
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.exception_handler(Exception)
def global_exception_handler(request: Request, exc: Exception):
    """Ensure all errors return JSON and log with ERROR level (red in console)."""
    if isinstance(exc, HTTPException):
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
    logger.exception("Unhandled exception: %s", exc, exc_info=True)
    content = {"detail": "Internal server error"}
    if settings.env == "development":
        content["detail"] = str(exc)
    return JSONResponse(status_code=500, content=content)


@app.get("/health")
def health():
    return {"status": "ok"}
