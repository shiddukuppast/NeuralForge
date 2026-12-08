import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_DIR.parent

load_dotenv(BACKEND_DIR / ".env")


def _resolve_model_path(raw_path: str) -> Path:
    candidate = Path(raw_path)
    if candidate.is_absolute():
        return candidate
    backend_relative = (BACKEND_DIR / candidate).resolve()
    if backend_relative.exists():
        return backend_relative
    return (PROJECT_ROOT / candidate).resolve()


@dataclass(frozen=True)
class Settings:
    project_name: str
    version: str
    mongodb_uri: str
    mongodb_db_name: str
    backend_host: str
    backend_port: int
    model_path: Path
    model_display_path: str
    cors_allowed_origins: list[str]
    jwt_secret: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    auth_cookie_name: str
    auth_cookie_secure: bool
    auth_cookie_samesite: str
    enable_api_docs: bool
    max_request_body_bytes: int


def get_settings() -> Settings:
    raw_model_path = os.getenv(
        "MODEL_PATH", "../NeuralForge-Transformer/Output/final_model"
    )
    resolved_model_path = _resolve_model_path(raw_model_path)

    try:
        display_path = str(resolved_model_path.relative_to(PROJECT_ROOT))
    except ValueError:
        display_path = resolved_model_path.name

    raw_origins = os.getenv(
        "CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    )
    origins = [
        o.strip()
        for o in raw_origins.split(",")
        if o.strip() and o.strip() != "*"
    ]

    db_name = (
        os.getenv("MONGODB_DB_NAME")
        or os.getenv("MONGODB_DATABASE")
        or "neuralforge"
    )

    return Settings(
        project_name="NeuralForge",
        version="V1",
        mongodb_uri=os.getenv("MONGODB_URI", "mongodb://localhost:27017"),
        mongodb_db_name=db_name,
        backend_host=os.getenv("BACKEND_HOST", "0.0.0.0"),
        backend_port=int(os.getenv("BACKEND_PORT", "8000")),
        model_path=resolved_model_path,
        model_display_path=display_path,
        cors_allowed_origins=origins,
        jwt_secret=os.getenv("JWT_SECRET", ""),
        jwt_algorithm=os.getenv("JWT_ALGORITHM", "HS256").upper(),
        access_token_expire_minutes=int(
            os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
        ),
        auth_cookie_name=os.getenv(
            "AUTH_COOKIE_NAME", "neuralforge_access_token"
        ),
        auth_cookie_secure=os.getenv("AUTH_COOKIE_SECURE", "false").lower()
        in {"1", "true", "yes"},
        auth_cookie_samesite=os.getenv("AUTH_COOKIE_SAMESITE", "lax").lower(),
        enable_api_docs=os.getenv("ENABLE_API_DOCS", "true").lower()
        in {"1", "true", "yes"},
        max_request_body_bytes=int(
            os.getenv("MAX_REQUEST_BODY_BYTES", "65536")
        ),
    )


settings = get_settings()
