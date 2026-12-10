from __future__ import annotations

import fcntl
import logging
import shutil
import sys
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from checkpoint_manager import CheckpointManager
from config import PipelineConfig
from data_processor import DataProcessor, DatasetValidationError
from evaluator import evaluate_model
from metadata_manager import MetadataManager
from model_loader import load_model_for_training
from pdf_extractor import PdfExtractionError
from trainer import run_training

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("neuralforge.pipeline")


class PipelineLockError(RuntimeError):
    """Raised when another instance of main.py is already running."""


@contextmanager
def _exclusive_pipeline_lock(lock_path: Path):
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    handle = open(lock_path, "w", encoding="utf-8")
    try:
        fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError as exc:
        handle.close()
        raise PipelineLockError(
            "Another NeuralForge training pipeline run is already active."
        ) from exc

    try:
        handle.write(f"locked_at={datetime.now(timezone.utc).isoformat()}\n")
        handle.flush()
        yield
    finally:
        try:
            fcntl.flock(handle.fileno(), fcntl.LOCK_UN)
        finally:
            handle.close()


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def run_pipeline(config: PipelineConfig | None = None) -> int:
    cfg = config or PipelineConfig()
    cfg.ensure_directories()

    try:
        lock_ctx = _exclusive_pipeline_lock(cfg.lock_file_path)
    except PipelineLockError as exc:
        logger.error("%s", exc)
        return 1

    with lock_ctx:
        checkpoint_mgr = CheckpointManager(cfg)
        metadata_mgr = MetadataManager(cfg)
        data_proc = DataProcessor(cfg, metadata_mgr)

        checkpoint_mgr.cleanup_stale_staging()
        metadata_mgr.ensure_initialized()

        started_at = _utc_iso()
        next_version = checkpoint_mgr.get_next_version_number()
        incoming_names: list[str] = []
        incoming_hashes: dict[str, str] = {}
        training_type = "unknown"
        staging_version_dir: Path | None = None
        work_dir = cfg.output_dir / f".staging_trainer_v{next_version:03d}"

        try:
            # Step A: Discover and validate incoming datasets
            scan = data_proc.scan_incoming()
            if not scan.files_to_process:
                if scan.skipped_duplicates:
                    logger.info(
                        "All incoming datasets were already processed (%s). Skipping training.",
                        ", ".join(scan.skipped_duplicates),
                    )
                else:
                    logger.info(
                        "No new datasets found in %s. Exiting without training.",
                        cfg.incoming_dir,
                    )
                return 0

            incoming_names = [f.filename for f in scan.files_to_process]
            incoming_hashes = {f.filename: f.sha256 for f in scan.files_to_process}
            extracted_content_hashes = {
                f.filename: f.content_sha256 for f in scan.files_to_process
            }
            dataset_details = []
            for f in scan.files_to_process:
                rel_extracted = None
                if f.extracted_txt_path is not None:
                    try:
                        rel_extracted = str(
                            f.extracted_txt_path.relative_to(cfg.project_dir)
                        )
                    except ValueError:
                        rel_extracted = str(f.extracted_txt_path)
                dataset_details.append(
                    {
                        "filename": f.filename,
                        "source_type": f.source_type,
                        "sha256": f.sha256,
                        "content_sha256": f.content_sha256,
                        "num_pages": f.num_pages,
                        "word_count": f.word_count,
                        "paragraph_count": len(f.paragraph_refs),
                        "extracted_file": rel_extracted,
                        "processing_status": f.processing_status,
                    }
                )

            logger.info(
                "Detected %d new dataset file(s): %s",
                len(incoming_names),
                ", ".join(incoming_names),
            )

            # Step B: Check for an existing checkpoint and load model + tokenizer
            latest_ckpt_path, latest_version, latest_manifest = (
                checkpoint_mgr.get_latest_checkpoint()
            )
            artifacts = load_model_for_training(cfg, latest_ckpt_path)
            is_incremental = latest_ckpt_path is not None
            training_type = artifacts.training_type

            previous_val_loss: float | None = None
            if latest_manifest and isinstance(
                latest_manifest.get("validation_loss"), (int, float)
            ):
                previous_val_loss = float(latest_manifest["validation_loss"])
            else:
                last_run = metadata_mgr.get_last_successful_run()
                if last_run and isinstance(
                    last_run.get("validation_loss"), (int, float)
                ):
                    previous_val_loss = float(last_run["validation_loss"])

            # Step C: Build streaming datasets (with optional replay) and train
            prepared = data_proc.build_datasets(
                files_to_process=scan.files_to_process,
                tokenizer=artifacts.tokenizer,
                is_incremental=is_incremental,
            )

            staging_version_dir = checkpoint_mgr.create_staging_version_dir(
                next_version
            )
            if work_dir.exists():
                shutil.rmtree(work_dir)
            work_dir.mkdir(parents=True, exist_ok=True)

            train_outcome = run_training(
                config=cfg,
                model=artifacts.model,
                tokenizer=artifacts.tokenizer,
                train_dataset=prepared.train_dataset,
                valid_dataset=prepared.valid_dataset,
                staging_version_dir=staging_version_dir,
                work_dir=work_dir,
                is_incremental=is_incremental,
            )

            # Step D: Evaluate trained candidate checkpoint
            eval_outcome = evaluate_model(
                config=cfg,
                trainer=train_outcome.trainer,
                valid_dataset=prepared.valid_dataset,
                previous_validation_loss=previous_val_loss,
            )

            # Step E: Atomically promote checkpoint and update latest.json + final_model
            metrics_summary = {
                "train_loss": train_outcome.train_loss,
                "validation_loss": eval_outcome.validation_loss,
                "validation_perplexity": eval_outcome.validation_perplexity,
            }
            promoted_dir = checkpoint_mgr.promote_checkpoint(
                staging_dir=staging_version_dir,
                version=next_version,
                metrics=metrics_summary,
                training_type=training_type,
                datasets=incoming_names,
            )

            # Step F: Archive successfully processed datasets
            archived_names = data_proc.archive_datasets(
                scan.files_to_process, version=next_version
            )

            # Step G: Record successful run metadata
            try:
                rel_ckpt = str(promoted_dir.relative_to(cfg.project_dir))
            except ValueError:
                rel_ckpt = str(promoted_dir)

            run_record: dict[str, Any] = {
                "version": next_version,
                "dataset": incoming_names[0] if len(incoming_names) == 1 else ", ".join(incoming_names),
                "datasets": incoming_names,
                "archived_datasets": archived_names,
                "dataset_hash": (
                    incoming_hashes[incoming_names[0]]
                    if len(incoming_names) == 1
                    else None
                ),
                "dataset_hashes": incoming_hashes,
                "extracted_content_hashes": extracted_content_hashes,
                "dataset_details": dataset_details,
                "training_type": training_type,
                "source_checkpoint": (
                    f"version_{latest_version:03d}"
                    if latest_version and latest_version > 0
                    else ("final_model" if latest_ckpt_path else cfg.base_model_name)
                ),
                "device": artifacts.device.type,
                "started_at": started_at,
                "completed_at": _utc_iso(),
                "epochs": train_outcome.epochs,
                "learning_rate": train_outcome.learning_rate,
                "max_length": cfg.max_length,
                "train_samples": prepared.train_count,
                "validation_samples": prepared.valid_count,
                "replay_samples": prepared.replay_count,
                "global_step": train_outcome.global_step,
                "train_loss": train_outcome.train_loss,
                "validation_loss": eval_outcome.validation_loss,
                "validation_perplexity": eval_outcome.validation_perplexity,
                "previous_validation_loss": eval_outcome.previous_validation_loss,
                "checkpoint": rel_ckpt,
                "status": "success",
                "error": None,
            }
            metadata_mgr.record_run(run_record)

            logger.info(
                "Pipeline completed successfully! Promoted %s | Archived: %s",
                rel_ckpt,
                ", ".join(archived_names),
            )
            return 0

        except (DatasetValidationError, PdfExtractionError) as exc:
            logger.error("Dataset validation failed: %s", exc)
            failed_names = incoming_names or sorted(
                p.name
                for p in cfg.incoming_dir.iterdir()
                if p.is_file() and not p.name.startswith(".")
            )
            metadata_mgr.record_run(
                {
                    "version": next_version,
                    "datasets": failed_names,
                    "dataset_hashes": incoming_hashes,
                    "training_type": training_type,
                    "started_at": started_at,
                    "completed_at": _utc_iso(),
                    "checkpoint": None,
                    "status": "failed",
                    "error": str(exc),
                }
            )
            return 1
        except Exception as exc:
            logger.exception("Training pipeline failed: %s", exc)
            metadata_mgr.record_run(
                {
                    "version": next_version,
                    "datasets": incoming_names,
                    "dataset_hashes": incoming_hashes,
                    "training_type": training_type,
                    "started_at": started_at,
                    "completed_at": _utc_iso(),
                    "checkpoint": None,
                    "status": "failed",
                    "error": str(exc),
                }
            )
            return 1
        finally:
            if staging_version_dir and staging_version_dir.exists():
                shutil.rmtree(staging_version_dir, ignore_errors=True)
            if work_dir.exists():
                shutil.rmtree(work_dir, ignore_errors=True)
            checkpoint_mgr.cleanup_stale_staging()


if __name__ == "__main__":
    sys.exit(run_pipeline())
