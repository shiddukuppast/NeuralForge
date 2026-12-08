from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
from jwt import InvalidTokenError as PyJWTInvalidTokenError

from app.core.config import settings

_password_hasher = PasswordHasher()
_ALLOWED_JWT_ALGORITHMS = {"HS256", "HS384", "HS512"}
_DUMMY_PASSWORD_HASH = _password_hasher.hash("NeuralForge-Timing-Pad-DoNotUse-99!")


class AuthConfigurationError(RuntimeError):
    """Raised when required authentication configuration (e.g. JWT_SECRET) is missing or weak."""


class InvalidAuthTokenError(ValueError):
    """Raised when an authentication token is missing, expired, or invalid."""


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against an Argon2 password hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Run constant-cost Argon2 verification when an account does not exist to prevent timing enumeration."""
    verify_password(plain_password, _DUMMY_PASSWORD_HASH)


def password_needs_rehash(password_hash: str) -> bool:
    try:
        return _password_hasher.check_needs_rehash(password_hash)
    except InvalidHashError:
        return False


def _require_jwt_settings() -> tuple[str, str]:
    secret = settings.jwt_secret
    if (
        not secret
        or len(secret) < 32
        or secret == "replace-with-a-strong-random-secret"
    ):
        raise AuthConfigurationError(
            "JWT_SECRET environment variable must be configured with at least 32 characters."
        )
    if settings.jwt_algorithm not in _ALLOWED_JWT_ALGORITHMS:
        raise AuthConfigurationError(
            "JWT_ALGORITHM must be one of HS256, HS384, or HS512."
        )
    return secret, settings.jwt_algorithm


def create_access_token(user_id: str, email: str) -> tuple[str, int]:
    """Create a signed JWT access token and return (token, expires_in_seconds)."""
    secret, algorithm = _require_jwt_settings()
    now = datetime.now(timezone.utc)
    expires_delta = timedelta(minutes=settings.access_token_expire_minutes)
    exp = now + expires_delta

    payload: dict[str, Any] = {
        "sub": user_id,
        "email": email,
        "iat": int(now.timestamp()),
        "exp": int(exp.timestamp()),
    }
    token = jwt.encode(payload, secret, algorithm=algorithm)
    return token, int(expires_delta.total_seconds())


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a signed JWT access token."""
    secret, algorithm = _require_jwt_settings()
    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=[algorithm],
            options={"require": ["sub", "exp", "iat"]},
        )
        return payload
    except PyJWTInvalidTokenError as exc:
        raise InvalidAuthTokenError("Invalid or expired authentication token.") from exc
