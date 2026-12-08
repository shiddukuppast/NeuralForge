from __future__ import annotations

from fastapi import HTTPException, Request, status

from app.core.config import settings
from app.core.database import DatabaseUnavailableError
from app.core.security import AuthConfigurationError
from app.schemas.auth import UserOut
from app.services import auth_service
from app.services.auth_service import InvalidCredentialsError


def extract_auth_token(request: Request) -> str | None:
    """Extract JWT from Authorization Bearer header or HttpOnly auth cookie."""
    auth_header = request.headers.get("Authorization", "")
    if auth_header.lower().startswith("bearer "):
        bearer_token = auth_header[7:].strip()
        if bearer_token:
            return bearer_token
    cookie_token = request.cookies.get(settings.auth_cookie_name)
    return cookie_token.strip() if cookie_token else None


def verify_csrf_for_cookie_mutation(request: Request) -> None:
    """Protect cookie-authenticated mutating requests from cross-site CSRF."""
    has_bearer = request.headers.get("Authorization", "").lower().startswith("bearer ")
    has_cookie = settings.auth_cookie_name in request.cookies
    if has_cookie and not has_bearer:
        origin = request.headers.get("Origin")
        requested_with = request.headers.get("X-Requested-With")
        if origin and origin not in settings.cors_allowed_origins:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cross-origin request blocked.",
            )
        if not origin and not requested_with:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing CSRF protection header.",
            )


def get_current_user(request: Request) -> UserOut:
    """Authenticate the current request via JWT and return the verified user."""
    token = extract_auth_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        return auth_service.get_current_user_from_token(token)
    except InvalidCredentialsError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except AuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc


def get_current_user_for_mutation(request: Request) -> UserOut:
    """Authenticate mutating requests and enforce cookie CSRF checks."""
    verify_csrf_for_cookie_mutation(request)
    return get_current_user(request)
