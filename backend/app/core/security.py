import secrets
import string
from datetime import datetime, timedelta
from typing import Any

from jose import JWTError, jwt
from passlib.context import CryptContext
from app.config import get_settings

settings = get_settings()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=settings.bcrypt_rounds)


def generate_secure_password(length: int = 12) -> str:
    """Generate a random password that satisfies typical policy (upper, lower, digit, special)."""
    lower = string.ascii_lowercase
    upper = string.ascii_uppercase
    digits = string.digits
    special = "@$!%*?&"
    all_chars = lower + upper + digits + special
    # Ensure at least one of each required type
    parts = [
        secrets.choice(lower),
        secrets.choice(lower),
        secrets.choice(upper),
        secrets.choice(upper),
        secrets.choice(digits),
        secrets.choice(digits),
        secrets.choice(special),
        secrets.choice(special),
    ]
    remaining = length - len(parts)
    parts.extend(secrets.choice(all_chars) for _ in range(max(0, remaining)))
    return "".join(secrets.SystemRandom().sample(parts, len(parts)))


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def _parse_expiry(expiry: str) -> int:
    """Parse expiry like 180d, 24h into seconds."""
    expiry = expiry.strip().lower()
    if expiry.endswith("d"):
        return int(expiry[:-1]) * 24 * 60 * 60
    if expiry.endswith("h"):
        return int(expiry[:-1]) * 60 * 60
    if expiry.endswith("m"):
        return int(expiry[:-1]) * 60
    return int(expiry)


def create_access_token(subject: str | Any, extra: dict | None = None) -> str:
    expire = datetime.utcnow() + timedelta(seconds=_parse_expiry(settings.jwt_access_expiry))
    to_encode = {"sub": str(subject), "exp": expire, "type": "access"}
    if extra:
        to_encode.update(extra)
    return jwt.encode(to_encode, settings.jwt_secret, algorithm="HS256")


def create_refresh_token(subject: str | Any) -> str:
    expire = datetime.utcnow() + timedelta(seconds=_parse_expiry(settings.jwt_refresh_expiry))
    to_encode = {"sub": str(subject), "exp": expire, "type": "refresh"}
    return jwt.encode(to_encode, settings.jwt_secret, algorithm="HS256")


def decode_token(token: str) -> dict | None:
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        return payload
    except JWTError:
        return None
