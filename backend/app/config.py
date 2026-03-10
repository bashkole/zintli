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
    sqlalchemy_echo: bool = os.getenv("SQLALCHEMY_ECHO", "0").lower() in ("1", "true", "yes")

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

    super_user_email: str = os.getenv("SUPER_USER_EMAIL", "admin@zintli.app") or "admin@zintli.app"

    # SMTP (for password reset emails - use same vars as .archive/.env)
    smtp_host: str = os.getenv("EMAIL_HOST", "mail.zintli.app")
    smtp_port: int = int(os.getenv("EMAIL_PORT", "587"))
    smtp_use_tls: bool = os.getenv("EMAIL_USE_TLS", "1").lower() in ("1", "true", "yes")
    smtp_user: str = os.getenv("EMAIL_HOST_USER", "")
    smtp_password: str = os.getenv("EMAIL_HOST_PASSWORD", "")
    smtp_from: str = os.getenv("DEFAULT_FROM_EMAIL", "Zintli <no-reply@zintli.app>")

    # Password reset
    password_reset_url: str = os.getenv("PASSWORD_RESET_URL", "https://zintli.app/reset-password.html")
    password_reset_token_expiry: int = int(os.getenv("PASSWORD_RESET_TOKEN_EXPIRY", "3600"))

    # Email verification
    verify_email_url: str = os.getenv("VERIFY_EMAIL_URL", "https://zintli.app/verify-email.html")
    email_verification_token_expiry: int = int(os.getenv("EMAIL_VERIFICATION_TOKEN_EXPIRY", "86400"))  # 24h
    email_verification_resend_minutes: int = int(os.getenv("EMAIL_VERIFICATION_RESEND_MINUTES", "5"))


@lru_cache
def get_settings() -> Settings:
    return Settings()
