from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

import torch
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    PreTrainedModel,
    PreTrainedTokenizerBase,
)

from config import PipelineConfig

logger = logging.getLogger(__name__)


class ModelCompatibilityError(RuntimeError):
    """Raised when a checkpoint is incompatible with DistilGPT2 causal LM."""


@dataclass
class LoadedTrainingArtifacts:
    model: PreTrainedModel
    tokenizer: PreTrainedTokenizerBase
    device: torch.device
    source: str
    training_type: str


def select_device() -> torch.device:
    """Select Apple Silicon MPS if available, CUDA if available, otherwise CPU."""
    if getattr(torch.backends, "mps", None) is not None:
        if torch.backends.mps.is_built() and torch.backends.mps.is_available():
            return torch.device("mps")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


def _verify_compatibility(
    model: PreTrainedModel, tokenizer: PreTrainedTokenizerBase, source: str
) -> None:
    model_type = getattr(model.config, "model_type", None)
    if model_type != "gpt2":
        raise ModelCompatibilityError(
            f"Incompatible model_type '{model_type}' at {source}; expected 'gpt2' (DistilGPT2)."
        )

    if tokenizer.eos_token is None:
        raise ModelCompatibilityError(
            f"Tokenizer at {source} is missing eos_token."
        )

    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    model.config.pad_token_id = tokenizer.pad_token_id

    emb_size = int(model.get_input_embeddings().weight.shape[0])
    tok_size = len(tokenizer)
    if tok_size > emb_size:
        raise ModelCompatibilityError(
            f"Tokenizer vocab size ({tok_size}) exceeds model embedding rows ({emb_size}) at {source}."
        )


def load_model_for_training(
    config: PipelineConfig,
    checkpoint_path: Path | None,
) -> LoadedTrainingArtifacts:
    """
    Load either:
    - Case 1 (checkpoint_path is None): Base distilbert/distilgpt2 from Hugging Face.
    - Case 2 (checkpoint_path is set): Existing local checkpoint (local_files_only=True).
    """
    if checkpoint_path is not None:
        source = str(checkpoint_path)
        training_type = "incremental_fine_tuning"
        logger.info("Loading existing checkpoint from %s", source)
        tokenizer = AutoTokenizer.from_pretrained(source, local_files_only=True)
        model = AutoModelForCausalLM.from_pretrained(source, local_files_only=True)
    else:
        source = config.base_model_name
        training_type = "initial_training"
        logger.info("No local checkpoint found. Loading base model %s", source)
        tokenizer = AutoTokenizer.from_pretrained(source)
        model = AutoModelForCausalLM.from_pretrained(source)

    _verify_compatibility(model, tokenizer, source)

    device = select_device()
    try:
        model.to(device)
    except Exception as exc:
        if device.type == "mps":
            logger.warning(
                "Could not move model to MPS (%s); falling back to CPU.", exc
            )
            device = torch.device("cpu")
            model.to(device)
        else:
            raise

    logger.info(
        "Model ready (%s) on device=%s | training_type=%s",
        source,
        device.type,
        training_type,
    )
    return LoadedTrainingArtifacts(
        model=model,
        tokenizer=tokenizer,
        device=device,
        source=source,
        training_type=training_type,
    )
