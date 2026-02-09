from pydantic_settings import BaseSettings
from functools import lru_cache
import os


def _parse_list(value: str | None) -> list[str]:
    if not value:
        return []
    return [s.strip() for s in value.split(",") if s.strip()]


class Settings(BaseSettings):
    env: str = os.getenv("ENV", "development")
    port: int = int(os.getenv("PORT", "8000"))

    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql://zintli:password@localhost:5435/zintli_dev",
    )

    jwt_secret: str = os.getenv(
        "JWT_SECRET",
        "your-super-secret-jwt-key-change-in-production",
    )
    jwt_access_expiry: str = os.getenv("JWT_ACCESS_EXPIRY", "180d")
    jwt_refresh_expiry: str = os.getenv("JWT_REFRESH_EXPIRY", "180d")

    cors_origins: str = "http://localhost:3001,http://localhost:5173,http://localhost:19000"

    @property
    def cors_origins_list(self) -> list[str]:
        return _parse_list(os.getenv("CORS_ORIGINS", self.cors_origins)) or [
            "http://localhost:3001",
            "http://localhost:5173",
            "http://localhost:19000",
        ]

    model_config = {"env_file": ".env", "extra": "ignore"}

    bcrypt_rounds: int = int(os.getenv("BCRYPT_ROUNDS", "12"))
    password_min_length: int = int(os.getenv("PASSWORD_MIN_LENGTH", "8"))


@lru_cache
def get_settings() -> Settings:
    return Settings()
