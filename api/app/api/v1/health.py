"""
Health Check Endpoints
Verify service status and connectivity
"""

from fastapi import APIRouter, status
from pydantic import BaseModel
from datetime import datetime
from app.core.config import settings

router = APIRouter()

class HealthResponse(BaseModel):
    """Health check response model"""
    status: str
    timestamp: datetime
    version: str
    environment: str
    services: dict

@router.get(
    "/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="Health Check",
    description="Check if the API is running and all services are available"
)
async def health_check():
    """
    Health check endpoint
    
    Returns:
        HealthResponse: Service health status
    """
    
    # TODO: Add actual database/redis/mongodb connectivity checks
    services = {
        "database": "healthy",  # Will check PostgreSQL connection
        "redis": "healthy",     # Will check Redis connection
        "mongodb": "healthy",   # Will check MongoDB connection
        "litellm": "not_configured" if not settings.LITELLM_API_KEY else "healthy"
    }
    
    return HealthResponse(
        status="healthy",
        timestamp=datetime.utcnow(),
        version=settings.VERSION,
        environment=settings.ENVIRONMENT,
        services=services
    )

@router.get(
    "/health/ping",
    status_code=status.HTTP_200_OK,
    summary="Simple Ping",
    description="Simple ping endpoint for basic connectivity check"
)
async def ping():
    """Simple ping endpoint"""
    return {"ping": "pong"}

@router.get(
    "/health/ready",
    status_code=status.HTTP_200_OK,
    summary="Readiness Check",
    description="Check if service is ready to accept traffic"
)
async def readiness():
    """
    Readiness check endpoint
    Used by Kubernetes/Docker health checks
    """
    # TODO: Add checks for database connections
    return {
        "ready": True,
        "timestamp": datetime.utcnow().isoformat()
    }

@router.get(
    "/health/live",
    status_code=status.HTTP_200_OK,
    summary="Liveness Check",
    description="Check if service is alive"
)
async def liveness():
    """
    Liveness check endpoint
    Used by Kubernetes/Docker health checks
    """
    return {
        "alive": True,
        "timestamp": datetime.utcnow().isoformat()
    }

