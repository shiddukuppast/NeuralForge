from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo.errors import DuplicateKeyError

from app.core.database import db_manager
from app.core.security import (
    InvalidAuthTokenError,
    create_access_token,
    decode_access_token,
    hash_password,
    password_needs_rehash,
    verify_dummy_password,
    verify_password,
)
from app.schemas.auth import AuthResponse, LoginRequest, SignupRequest, UserOut


class DuplicateEmailError(ValueError):
    """Raised when registering an email that already exists."""


class InvalidCredentialsError(PermissionError):
    """Raised when login credentials or auth tokens are invalid."""


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _serialize_user(doc: dict[str, Any]) -> UserOut:
    return UserOut(
        id=str(doc["_id"]),
        full_name=doc["full_name"],
        email=doc["email"],
        created_at=doc["created_at"],
    )


def signup_user(payload: SignupRequest) -> AuthResponse:
    """Register a new user in MongoDB with an Argon2-hashed password."""
    normalized_email = str(payload.email).strip().lower()

    existing = db_manager.users.find_one(
        {"email": normalized_email}, {"_id": 1}
    )
    if existing is not None:
        raise DuplicateEmailError(
            "An account with this email address already exists."
        )

    now = _utc_now()
    user_doc: dict[str, Any] = {
        "full_name": payload.full_name,
        "email": normalized_email,
        "password_hash": hash_password(payload.password),
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = db_manager.users.insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise DuplicateEmailError(
            "An account with this email address already exists."
        ) from exc

    user_doc["_id"] = result.inserted_id
    user_out = _serialize_user(user_doc)
    token, expires_in = create_access_token(
        user_id=user_out.id, email=user_out.email
    )

    return AuthResponse(
        access_token=token,
        expires_in=expires_in,
        user=user_out,
    )


def login_user(payload: LoginRequest) -> AuthResponse:
    """Authenticate an existing user by email and Argon2 password verification."""
    normalized_email = str(payload.email).strip().lower()
    user_doc = db_manager.users.find_one({"email": normalized_email})

    if user_doc is None:
        verify_dummy_password(payload.password)
        raise InvalidCredentialsError("Invalid email or password.")

    if not verify_password(
        payload.password, user_doc.get("password_hash", "")
    ):
        raise InvalidCredentialsError("Invalid email or password.")

    if password_needs_rehash(user_doc["password_hash"]):
        db_manager.users.update_one(
            {"_id": user_doc["_id"]},
            {
                "$set": {
                    "password_hash": hash_password(payload.password),
                    "updated_at": _utc_now(),
                }
            },
        )

    user_out = _serialize_user(user_doc)
    token, expires_in = create_access_token(
        user_id=user_out.id, email=user_out.email
    )

    return AuthResponse(
        access_token=token,
        expires_in=expires_in,
        user=user_out,
    )


def get_current_user_from_token(token: str) -> UserOut:
    """Validate a JWT token and return the corresponding safe user profile."""
    try:
        claims = decode_access_token(token)
        user_id = str(claims["sub"])
        oid = ObjectId(user_id)
    except (InvalidAuthTokenError, InvalidId, KeyError) as exc:
        raise InvalidCredentialsError(
            "Invalid or expired authentication token."
        ) from exc

    user_doc = db_manager.users.find_one(
        {"_id": oid}, {"password_hash": 0}
    )
    if user_doc is None:
        raise InvalidCredentialsError("Authenticated user no longer exists.")

    return _serialize_user(user_doc)
