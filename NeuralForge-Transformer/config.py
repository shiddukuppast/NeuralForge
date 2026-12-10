from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


@dataclass
class PipelineConfig:
    """Centralized configuration for the NeuralForge V2 automated training pipeline."""

    project_name: str = "NeuralForge"
    base_model_name: str = "distilbert/distilgpt2"

    # Directory layout (always resolved relative to NeuralForge-Transformer/)
    project_dir: Path = BASE_DIR
    data_dir: Path = field(default_factory=lambda: BASE_DIR / "data")
    incoming_dir: Path = field(default_factory=lambda: BASE_DIR / "data" / "incoming")
    processed_dir: Path = field(
        default_factory=lambda: BASE_DIR / "data" / "processed"
    )
    trained_data_dir: Path = field(
        default_factory=lambda: BASE_DIR / "data" / "trained_data"
    )
    output_dir: Path = field(default_factory=lambda: BASE_DIR / "Output")
    checkpoints_dir: Path = field(
        default_factory=lambda: BASE_DIR / "Output" / "checkpoints"
    )
    final_model_dir: Path = field(
        default_factory=lambda: BASE_DIR / "Output" / "final_model"
    )
    latest_manifest_path: Path = field(
        default_factory=lambda: BASE_DIR / "Output" / "latest.json"
    )
    history_file_path: Path = field(
        default_factory=lambda: BASE_DIR / "data" / "trained_data" / "training_history.json"
    )
    lock_file_path: Path = field(
        default_factory=lambda: BASE_DIR / ".pipeline.lock"
    )

    # Supported dataset settings
    supported_extensions: tuple[str, ...] = (".txt", ".pdf")
    min_paragraph_chars: int = 50
    min_paragraphs_required: int = 3
    scanned_pdf_min_chars_per_page: int = 25
    validation_ratio: float = 0.2
    random_seed: int = 42

    # Replay mechanism to mitigate catastrophic forgetting during incremental fine-tuning
    enable_replay: bool = True
    replay_ratio: float = 0.25
    max_replay_samples: int = 200

    # Training hyperparameters (matching original train.py defaults)
    max_length: int = 128
    num_train_epochs: float = 5.0
    incremental_epochs: float = 3.0
    per_device_train_batch_size: int = 2
    per_device_eval_batch_size: int = 2
    learning_rate: float = 5e-5
    incremental_learning_rate: float = 3e-5
    logging_steps: int = 5
    max_steps: int = -1

    # Checkpoint compatibility & promotion safety
    allow_legacy_final_model_fallback: bool = True
    max_valid_eval_loss: float = 20.0

    def ensure_directories(self) -> None:
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.incoming_dir.mkdir(parents=True, exist_ok=True)
        self.processed_dir.mkdir(parents=True, exist_ok=True)
        self.trained_data_dir.mkdir(parents=True, exist_ok=True)
        self.output_dir.mkdir(parents=True, exist_ok=True)
        self.checkpoints_dir.mkdir(parents=True, exist_ok=True)
