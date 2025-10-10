"""
Application Configuration
Loads settings from environment variables
"""

from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    """Application settings"""
    
    # Application
    APP_NAME: str = "Zintli AI API"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    
    # Database
    DATABASE_URL: str = "postgresql://djangouser:changeme@localhost:15432/djangodb"
    
    # MongoDB
    MONGODB_URL: str = "mongodb://admin:changeme@localhost:37017/zintli?authSource=admin"
    
    # Redis
    REDIS_URL: str = "redis://localhost:16379/0"
    
    # Security
    SECRET_KEY: str = "development-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # AI Services
    LITELLM_API_KEY: str = ""
    LITELLM_MODEL: str = "gpt-4o-mini"
    SCRAPING_RATE_LIMIT: int = 10
    
    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:19006",
        "http://localhost:18080",
        "http://localhost:3000"
    ]
    
    class Config:
        env_file = ".env"
        case_sensitive = True

# Create settings instance
settings = Settings()

