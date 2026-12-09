from __future__ import annotations

import logging
from dataclasses import dataclass
from pathlib import Path

from torch.utils.data import Dataset
from transformers import (
    DataCollatorForLanguageModeling,
    PreTrainedModel,
    PreTrainedTokenizerBase,
    Trainer,
    TrainingArguments,
)

from config import PipelineConfig

logger = logging.getLogger(__name__)


class TrainingExecutionError(RuntimeError):
    """Raised when model training or saving fails."""


@dataclass
class TrainingOutcome:
    trainer: Trainer
    train_loss: float
    epochs: float
    learning_rate: float
    global_step: int


def run_training(
    config: PipelineConfig,
    model: PreTrainedModel,
    tokenizer: PreTrainedTokenizerBase,
    train_dataset: Dataset,
    valid_dataset: Dataset,
    staging_version_dir: Path,
    work_dir: Path,
    is_incremental: bool,
) -> TrainingOutcome:
    """Fine-tune DistilGPT2 with causal LM objective and save candidate weights to staging."""
    epochs = (
        config.incremental_epochs if is_incremental else config.num_train_epochs
    )
    learning_rate = (
        config.incremental_learning_rate if is_incremental else config.learning_rate
    )

    data_collator = DataCollatorForLanguageModeling(
        tokenizer=tokenizer,
        mlm=False,
    )

    train_args = TrainingArguments(
        output_dir=str(work_dir),
        num_train_epochs=epochs,
        max_steps=config.max_steps,
        per_device_train_batch_size=config.per_device_train_batch_size,
        per_device_eval_batch_size=config.per_device_eval_batch_size,
        learning_rate=learning_rate,
        fp16=False,
        dataloader_pin_memory=False,
        eval_strategy="epoch",
        save_strategy="no",
        logging_steps=config.logging_steps,
        seed=config.random_seed,
        report_to="none",
    )

    trainer = Trainer(
        model=model,
        args=train_args,
        train_dataset=train_dataset,
        eval_dataset=valid_dataset,
        data_collator=data_collator,
    )

    try:
        logger.info(
            "Starting %s (epochs=%s, lr=%s, train_samples=%d, valid_samples=%d)...",
            "incremental fine-tuning" if is_incremental else "initial training",
            epochs,
            learning_rate,
            len(train_dataset),
            len(valid_dataset),
        )
        result = trainer.train()
        train_loss = float(result.training_loss)
        global_step = int(result.global_step)

        trainer.save_model(str(staging_version_dir))
        tokenizer.save_pretrained(str(staging_version_dir))

        return TrainingOutcome(
            trainer=trainer,
            train_loss=round(train_loss, 6),
            epochs=float(epochs),
            learning_rate=float(learning_rate),
            global_step=global_step,
        )
    except Exception as exc:
        raise TrainingExecutionError(f"Training failed: {exc}") from exc
