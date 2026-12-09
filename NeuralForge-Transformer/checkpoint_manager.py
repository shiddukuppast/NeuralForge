from __future__ import annotations

import json
import os
import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from config import PipelineConfig

_VERSION_PATTERN = re.compile(r"^version_(\d+)$")


class CheckpointError(RuntimeError):
    """Raised when checkpoint validation or promotion fails."""


class CheckpointManager:
    """Manages versioned checkpoints, latest.json manifest, and safe Output/final_model sync."""

    def __init__(self, config: PipelineConfig) -> None:
        self.config = config

    @staticmethod
    def is_valid_checkpoint_dir(path: Path) -> bool:
        """Check that a checkpoint directory contains model weights, config, and tokenizer."""
        if not path.is_dir():
            return False
        has_config = (path / "config.json").is_file()
        has_weights = (path / "model.safetensors").is_file() or (
            path / "pytorch_model.bin"
        ).is_file()
        has_tokenizer = (path / "tokenizer_config.json").is_file() and (
            (path / "tokenizer.json").is_file()
            or ((path / "vocab.json").is_file() and (path / "merges.txt").is_file())
        )
        return has_config and has_weights and has_tokenizer

    def _resolve_path(self, raw_path: str) -> Path:
        candidate = Path(raw_path)
        if candidate.is_absolute():
            return candidate
        return (self.config.project_dir / candidate).resolve()

    def _scan_versioned_checkpoints(self) -> list[tuple[int, Path]]:
        if not self.config.checkpoints_dir.exists():
            return []
        found: list[tuple[int, Path]] = []
        for entry in self.config.checkpoints_dir.iterdir():
            if not entry.is_dir() or entry.name.startswith("."):
                continue
            match = _VERSION_PATTERN.match(entry.name)
            if not match:
                continue
            if self.is_valid_checkpoint_dir(entry):
                found.append((int(match.group(1)), entry))
        found.sort(key=lambda item: item[0])
        return found

    def get_next_version_number(self) -> int:
        versions = self._scan_versioned_checkpoints()
        if versions:
            return versions[-1][0] + 1
        manifest = self.read_latest_manifest()
        if manifest and isinstance(manifest.get("version"), int):
            return int(manifest["version"]) + 1
        return 1

    def read_latest_manifest(self) -> dict[str, Any] | None:
        path = self.config.latest_manifest_path
        if not path.is_file():
            return None
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return None
        if not isinstance(data, dict):
            return None
        ckpt_rel = data.get("checkpoint")
        if not isinstance(ckpt_rel, str) or not ckpt_rel:
            return None
        resolved = self._resolve_path(ckpt_rel)
        if not self.is_valid_checkpoint_dir(resolved):
            return None
        return data

    def get_latest_checkpoint(self) -> tuple[Path | None, int | None, dict[str, Any] | None]:
        """
        Return (checkpoint_path, version_number, manifest_dict) for the latest valid checkpoint.
        Prefers validated Output/latest.json, then newest version_XXX, then legacy final_model fallback.
        """
        manifest = self.read_latest_manifest()
        if manifest is not None:
            resolved = self._resolve_path(manifest["checkpoint"])
            version = manifest.get("version")
            return resolved, int(version) if isinstance(version, int) else None, manifest

        versions = self._scan_versioned_checkpoints()
        if versions:
            ver_num, ver_path = versions[-1]
            return ver_path, ver_num, None

        if (
            self.config.allow_legacy_final_model_fallback
            and self.is_valid_checkpoint_dir(self.config.final_model_dir)
        ):
            return self.config.final_model_dir, 0, None

        return None, None, None

    def create_staging_version_dir(self, version: int) -> Path:
        self.config.checkpoints_dir.mkdir(parents=True, exist_ok=True)
        staging = self.config.checkpoints_dir / f".staging_version_{version:03d}"
        if staging.exists():
            shutil.rmtree(staging)
        staging.mkdir(parents=True, exist_ok=True)
        return staging

    def _sync_final_model_atomically(self, source_dir: Path) -> None:
        """Atomically update Output/final_model so the FastAPI backend always sees a complete model."""
        final_dir = self.config.final_model_dir
        staging_final = self.config.output_dir / ".staging_final_model"
        backup_final = self.config.output_dir / ".backup_final_model"

        if staging_final.exists():
            shutil.rmtree(staging_final)
        if backup_final.exists():
            shutil.rmtree(backup_final)

        shutil.copytree(source_dir, staging_final)
        if not self.is_valid_checkpoint_dir(staging_final):
            shutil.rmtree(staging_final, ignore_errors=True)
            raise CheckpointError("Staged final_model failed integrity validation.")

        try:
            if final_dir.exists():
                os.replace(final_dir, backup_final)
            os.replace(staging_final, final_dir)
            if backup_final.exists():
                shutil.rmtree(backup_final, ignore_errors=True)
        except Exception as exc:
            # Roll back final_model if swap failed
            if not final_dir.exists() and backup_final.exists():
                os.replace(backup_final, final_dir)
            shutil.rmtree(staging_final, ignore_errors=True)
            raise CheckpointError(f"Failed to promote final_model: {exc}") from exc

    def promote_checkpoint(
        self,
        staging_dir: Path,
        version: int,
        metrics: dict[str, Any],
        training_type: str,
        datasets: list[str],
    ) -> Path:
        """Promote a validated staging checkpoint to Output/checkpoints/version_XXX and update latest.json."""
        if not self.is_valid_checkpoint_dir(staging_dir):
            raise CheckpointError(
                f"Candidate checkpoint in {staging_dir} is incomplete; aborting promotion."
            )

        target_dir = self.config.checkpoints_dir / f"version_{version:03d}"
        if target_dir.exists():
            raise CheckpointError(
                f"Target checkpoint version directory already exists: {target_dir}"
            )

        os.replace(staging_dir, target_dir)

        try:
            relative_ckpt = str(target_dir.relative_to(self.config.project_dir))
        except ValueError:
            relative_ckpt = str(target_dir)

        manifest = {
            "project": self.config.project_name,
            "base_model": self.config.base_model_name,
            "version": version,
            "checkpoint": relative_ckpt,
            "training_type": training_type,
            "datasets": datasets,
            "train_loss": metrics.get("train_loss"),
            "validation_loss": metrics.get("validation_loss"),
            "validation_perplexity": metrics.get("validation_perplexity"),
            "promoted_at": datetime.now(timezone.utc).isoformat(),
        }

        tmp_manifest = self.config.output_dir / ".latest.json.tmp"
        with open(tmp_manifest, "w", encoding="utf-8") as handle:
            json.dump(manifest, handle, indent=2)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_manifest, self.config.latest_manifest_path)

        self._sync_final_model_atomically(target_dir)
        return target_dir

    def cleanup_stale_staging(self) -> None:
        for base in (self.config.output_dir, self.config.checkpoints_dir):
            if not base.exists():
                continue
            for entry in base.iterdir():
                if entry.name.startswith(".staging_") or entry.name.startswith(".backup_"):
                    if entry.is_dir():
                        shutil.rmtree(entry, ignore_errors=True)
                    else:
                        entry.unlink(missing_ok=True)
