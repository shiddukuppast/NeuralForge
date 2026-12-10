from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from config import PipelineConfig


class MetadataManager:
    """Manages training_history.json in data/trained_data/ with atomic writes."""

    def __init__(self, config: PipelineConfig) -> None:
        self.config = config
        self.history_path = config.history_file_path

    def _default_history(self) -> dict[str, Any]:
        return {
            "project": self.config.project_name,
            "base_model": self.config.base_model_name,
            "training_runs": [],
        }

    def load_history(self) -> dict[str, Any]:
        if not self.history_path.exists():
            return self._default_history()

        try:
            raw = self.history_path.read_text(encoding="utf-8")
            data = json.loads(raw)
        except (OSError, json.JSONDecodeError) as exc:
            raise ValueError(
                f"Corrupted training history metadata at {self.history_path}: {exc}"
            ) from exc

        if not isinstance(data, dict) or not isinstance(
            data.get("training_runs"), list
        ):
            raise ValueError(
                f"Invalid training history structure in {self.history_path}"
            )

        return data

    def _atomic_write(self, data: dict[str, Any]) -> None:
        self.history_path.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = self.history_path.with_suffix(".json.tmp")
        with open(tmp_path, "w", encoding="utf-8") as handle:
            json.dump(data, handle, indent=2)
            handle.flush()
            os.fsync(handle.fileno())
        os.replace(tmp_path, self.history_path)

    def ensure_initialized(self) -> dict[str, Any]:
        if not self.history_path.exists():
            initial = self._default_history()
            self._atomic_write(initial)
            return initial
        return self.load_history()

    def get_processed_hashes(self) -> set[str]:
        """Return SHA-256 hashes of datasets and extracted contents from successful runs."""
        history = self.load_history()
        hashes: set[str] = set()
        for run in history["training_runs"]:
            if run.get("status") != "success":
                continue
            single_hash = run.get("dataset_hash")
            if isinstance(single_hash, str) and single_hash:
                hashes.add(single_hash)
            for field_name in ("dataset_hashes", "extracted_content_hashes"):
                multi_hashes = run.get(field_name)
                if isinstance(multi_hashes, dict):
                    for h in multi_hashes.values():
                        if isinstance(h, str) and h:
                            hashes.add(h)
        return hashes

    def get_successful_extracted_files(self) -> list[Path]:
        """Return existing extracted .txt paths from successful PDF training runs."""
        history = self.load_history()
        paths: list[Path] = []
        seen: set[Path] = set()
        for run in history["training_runs"]:
            if run.get("status") != "success":
                continue
            details = run.get("dataset_details")
            if not isinstance(details, list):
                continue
            for item in details:
                if not isinstance(item, dict):
                    continue
                rel = item.get("extracted_file")
                if not isinstance(rel, str) or not rel:
                    continue
                candidate = Path(rel)
                if not candidate.is_absolute():
                    candidate = (self.config.project_dir / candidate).resolve()
                if candidate.is_file() and candidate not in seen:
                    seen.add(candidate)
                    paths.append(candidate)
        return paths

    def get_last_successful_run(self) -> dict[str, Any] | None:
        history = self.load_history()
        for run in reversed(history["training_runs"]):
            if run.get("status") == "success":
                return run
        return None

    def record_run(self, run_entry: dict[str, Any]) -> dict[str, Any]:
        history = self.ensure_initialized()
        history["training_runs"].append(run_entry)
        self._atomic_write(history)
        return history
