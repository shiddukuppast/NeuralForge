from __future__ import annotations

import logging
import math
from dataclasses import dataclass

from torch.utils.data import Dataset
from transformers import Trainer

from config import PipelineConfig

logger = logging.getLogger(__name__)


class EvaluationError(RuntimeError):
    """Raised when evaluation fails or produces invalid/unhealthy metrics."""


@dataclass
class EvaluationOutcome:
    validation_loss: float
    validation_perplexity: float | None
    previous_validation_loss: float | None
    loss_delta: float | None


def evaluate_model(
    config: PipelineConfig,
    trainer: Trainer,
    valid_dataset: Dataset,
    previous_validation_loss: float | None,
) -> EvaluationOutcome:
    """Evaluate the trained checkpoint on the validation split and validate loss health."""
    try:
        results = trainer.evaluate(eval_dataset=valid_dataset)
    except Exception as exc:
        raise EvaluationError(f"Validation evaluation failed: {exc}") from exc

    raw_loss = results.get("eval_loss")
    if raw_loss is None:
        raise EvaluationError("Evaluation did not return 'eval_loss'.")

    val_loss = float(raw_loss)
    if not math.isfinite(val_loss):
        raise EvaluationError(f"Invalid non-finite validation loss: {val_loss}")

    if val_loss > config.max_valid_eval_loss:
        raise EvaluationError(
            f"Validation loss ({val_loss:.4f}) exceeded safety threshold "
            f"({config.max_valid_eval_loss:.4f}); checkpoint will not be promoted."
        )

    perplexity = round(math.exp(val_loss), 4) if val_loss < 50 else None
    rounded_val_loss = round(val_loss, 6)

    loss_delta: float | None = None
    if previous_validation_loss is not None:
        loss_delta = round(rounded_val_loss - float(previous_validation_loss), 6)
        direction = "improved" if loss_delta < 0 else "increased"
        logger.info(
            "Validation loss: %.4f (previous: %.4f, %s by %.4f) | Perplexity: %s",
            rounded_val_loss,
            previous_validation_loss,
            direction,
            abs(loss_delta),
            perplexity,
        )
    else:
        logger.info(
            "Validation loss: %.4f | Perplexity: %s",
            rounded_val_loss,
            perplexity,
        )

    return EvaluationOutcome(
        validation_loss=rounded_val_loss,
        validation_perplexity=perplexity,
        previous_validation_loss=previous_validation_loss,
        loss_delta=loss_delta,
    )
