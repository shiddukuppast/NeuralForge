from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app.api.dependencies import get_current_user, verify_csrf_for_cookie_mutation
from app.core.config import settings
from app.core.database import DatabaseUnavailableError
from app.core.security import AuthConfigurationError
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    LogoutResponse,
    SignupRequest,
    UserOut,
)
from app.services import auth_service
from app.services.auth_service import (
    DuplicateEmailError,
    InvalidCredentialsError,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookie(response: Response, token: str, max_age: int) -> None:
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=token,
        max_age=max_age,
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite=settings.auth_cookie_samesite,  # type: ignore[arg-type]
        path="/",
    )


@router.post(
    "/signup",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(payload: SignupRequest, response: Response) -> AuthResponse:
    """Register a new NeuralForge user and issue an authentication token + HttpOnly cookie."""
    try:
        auth_resp = auth_service.signup_user(payload)
        _set_auth_cookie(response, auth_resp.access_token, auth_resp.expires_in)
        return auth_resp
    except DuplicateEmailError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        ) from exc
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except AuthConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response) -> AuthResponse:
    """Authenticate an existing user and issue an authentication token + HttpOnly cookie."""
    try:
        auth_resp = auth_service.login_user(payload)
        _set_auth_cookie(response, auth_resp.access_token, auth_resp.expires_in)
        return auth_resp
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


@router.get("/me", response_model=UserOut)
def read_current_user(
    current_user: UserOut = Depends(get_current_user),
) -> UserOut:
    """Return the authenticated user's safe profile information."""
    return current_user


@router.post("/logout", response_model=LogoutResponse)
def logout(request: Request, response: Response) -> LogoutResponse:
    """Clear the HttpOnly auth cookie; client must also discard any session token."""
    verify_csrf_for_cookie_mutation(request)
    response.delete_cookie(
        key=settings.auth_cookie_name,
        path="/",
        httponly=True,
        secure=settings.auth_cookie_secure,
        samesite=settings.auth_cookie_samesite,  # type: ignore[arg-type]
    )
    return LogoutResponse(
        message="Logged out. Auth cookie cleared; stateless JWT tokens remain valid until expiration if retained elsewhere."
    )
