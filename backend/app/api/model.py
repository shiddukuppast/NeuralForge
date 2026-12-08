from __future__ import annotations

from fastapi import APIRouter

from app.models.model_loader import model_manager
from app.schemas.chat import GenerationSettings

router = APIRouter(prefix="/model", tags=["Model"])


@router.get("/status")
def get_model_status() -> dict[str, object]:
    """Return current local model load state, architecture, and execution device."""
    return model_manager.get_status_payload()


@router.get("/info")
def get_model_info() -> dict[str, object]:
    """Return factual V1 model architecture, objective, and supported generation parameters."""
    status_payload = model_manager.get_status_payload()
    defaults = GenerationSettings().model_dump()

    return {
        "project": "NeuralForge",
        "version": "V1",
        "model_name": "DistilGPT2",
        "base_model": "distilbert/distilgpt2",
        "architecture": status_payload["architecture"],
        "model_type": "Causal Language Model (Autoregressive)",
        "training_objective": "Next-token prediction",
        "training_dataset": "AI, ML and IoT explanatory text corpus",
        "loaded": status_payload["loaded"],
        "device": status_payload["device"],
        "supported_generation_settings": {
            "max_new_tokens": {"default": defaults["max_new_tokens"], "min": 1, "max": 512},
            "temperature": {"default": defaults["temperature"], "min": 0.1, "max": 2.0},
            "top_k": {"default": defaults["top_k"], "min": 0, "max": 500},
            "top_p": {"default": defaults["top_p"], "min": 0.01, "max": 1.0},
            "repetition_penalty": {"default": defaults["repetition_penalty"], "min": 1.0, "max": 3.0},
        },
    }
