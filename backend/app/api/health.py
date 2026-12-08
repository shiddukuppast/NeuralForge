from __future__ import annotations

from fastapi import APIRouter

from app.core.config import settings
from app.core.database import db_manager
from app.models.model_loader import model_manager

router = APIRouter(tags=["Health"])


@router.get("/health")
def get_health() -> dict[str, object]:
    """Report overall API, MongoDB, and local model loading status."""
    db_health = db_manager.check_health()
    model_status = model_manager.get_status_payload()

    overall_status = (
        "ok" if db_health["connected"] and model_status["loaded"] else "degraded"
    )

    return {
        "status": overall_status,
        "project": settings.project_name,
        "version": settings.version,
        "api": "online",
        "mongodb": db_health,
        "model": {
            "loaded": model_status["loaded"],
            "status": model_status["status"],
            "model_name": model_status["model_name"],
            "device": model_status["device"],
            "error": model_status["error"],
        },
    }
