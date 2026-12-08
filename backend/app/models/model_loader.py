from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer, PreTrainedModel, PreTrainedTokenizerBase

from app.core.config import settings

logger = logging.getLogger(__name__)


class ModelNotLoadedError(RuntimeError):
    """Raised when inference is requested before the model is loaded."""


def select_execution_device() -> torch.device:
    """Select Apple MPS if available, CUDA if available, otherwise CPU."""
    if getattr(torch.backends, "mps", None) is not None:
        if torch.backends.mps.is_built() and torch.backends.mps.is_available():
            return torch.device("mps")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


@dataclass
class LoadedModelState:
    tokenizer: PreTrainedTokenizerBase
    model: PreTrainedModel
    device: torch.device
    model_name: str
    architecture: str
    model_type: str
    max_positions: int


class LocalModelManager:
    def __init__(self) -> None:
        self._state: LoadedModelState | None = None
        self._load_error: str | None = None

    @property
    def is_loaded(self) -> bool:
        return self._state is not None

    @property
    def load_error(self) -> str | None:
        return self._load_error

    def load(self, model_path: Path | None = None) -> None:
        """Load tokenizer and DistilGPT2 model once at application startup."""
        target_path = model_path or settings.model_path
        if not target_path.exists():
            self._load_error = "Model directory not found."
            logger.error("Model directory not found at configured MODEL_PATH.")
            return

        try:
            logger.info("Loading tokenizer and model from %s", target_path)
            tokenizer = AutoTokenizer.from_pretrained(str(target_path))
            if tokenizer.pad_token is None and tokenizer.eos_token is not None:
                tokenizer.pad_token = tokenizer.eos_token

            model = AutoModelForCausalLM.from_pretrained(str(target_path))

            device = select_execution_device()
            try:
                model.to(device)
            except Exception as mps_exc:
                if device.type == "mps":
                    logger.warning(
                        "Failed to move model to MPS (%s); falling back to CPU.",
                        mps_exc,
                    )
                    device = torch.device("cpu")
                    model.to(device)
                else:
                    raise

            model.eval()
            if getattr(model.config, "pad_token_id", None) is None:
                model.config.pad_token_id = tokenizer.pad_token_id

            architectures = getattr(model.config, "architectures", None) or []
            architecture = (
                architectures[0] if architectures else model.__class__.__name__
            )
            max_positions = int(
                getattr(model.config, "n_positions", None)
                or getattr(model.config, "max_position_embeddings", 1024)
            )

            self._state = LoadedModelState(
                tokenizer=tokenizer,
                model=model,
                device=device,
                model_name="DistilGPT2",
                architecture=f"GPT-2 / DistilGPT2 ({architecture})",
                model_type="Causal Language Model",
                max_positions=max_positions,
            )
            self._load_error = None
            logger.info(
                "Loaded %s on device=%s (max_positions=%d)",
                self._state.model_name,
                device.type,
                max_positions,
            )
        except Exception as exc:
            self._state = None
            self._load_error = "Failed to load local model."
            logger.exception("Failed to load local model: %s", exc)

    def get_state(self) -> LoadedModelState:
        if self._state is None:
            detail = self._load_error or "Model has not been loaded."
            raise ModelNotLoadedError(detail)
        return self._state

    def unload(self) -> None:
        self._state = None

    def get_status_payload(self) -> dict[str, object]:
        if self._state is None:
            return {
                "loaded": False,
                "status": "Not Loaded",
                "model_name": "DistilGPT2",
                "architecture": "GPT-2 / DistilGPT2 (GPT2LMHeadModel)",
                "device": select_execution_device().type,
                "model_directory": settings.model_display_path,
                "error": self._load_error,
            }

        return {
            "loaded": True,
            "status": "Loaded",
            "model_name": self._state.model_name,
            "architecture": self._state.architecture,
            "device": self._state.device.type,
            "model_directory": settings.model_display_path,
            "error": None,
        }


model_manager = LocalModelManager()
