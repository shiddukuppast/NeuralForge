from __future__ import annotations

import hashlib
import logging
import random
import shutil
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING

from torch.utils.data import Dataset

from config import PipelineConfig
from metadata_manager import MetadataManager
from pdf_extractor import PdfExtractionError, extract_pdf_to_text

if TYPE_CHECKING:
    from transformers import PreTrainedTokenizerBase

logger = logging.getLogger(__name__)


class DatasetValidationError(ValueError):
    """Raised when incoming datasets are invalid, empty, or lack sufficient paragraphs."""


@dataclass(frozen=True)
class ParagraphRef:
    file_path: Path
    byte_start: int
    byte_end: int


@dataclass(frozen=True)
class ValidatedDatasetFile:
    path: Path
    filename: str
    source_type: str
    sha256: str
    content_sha256: str
    paragraph_refs: list[ParagraphRef]
    word_count: int
    extracted_txt_path: Path | None = None
    num_pages: int | None = None
    processing_status: str = "validated"


@dataclass
class IncomingBatchScan:
    files_to_process: list[ValidatedDatasetFile]
    skipped_duplicates: list[str]
    ignored_unsupported: list[str]


@dataclass
class PreparedDatasets:
    files_to_process: list[ValidatedDatasetFile]
    train_dataset: Dataset
    valid_dataset: Dataset
    train_count: int
    valid_count: int
    replay_count: int


class StreamingParagraphDataset(Dataset):
    """
    Memory-efficient PyTorch Dataset that reads paragraph slices by byte offset
    and tokenizes on demand instead of loading entire corpora into memory.
    """

    def __init__(
        self,
        refs: list[ParagraphRef],
        tokenizer: PreTrainedTokenizerBase,
        max_length: int,
    ) -> None:
        self.refs = refs
        self.tokenizer = tokenizer
        self.max_length = max_length

    def __len__(self) -> int:
        return len(self.refs)

    def __getitem__(self, index: int) -> dict[str, list[int]]:
        ref = self.refs[index]
        with open(ref.file_path, "rb") as handle:
            handle.seek(ref.byte_start)
            raw_bytes = handle.read(ref.byte_end - ref.byte_start)

        text = raw_bytes.decode("utf-8", errors="replace").strip()
        encoded = self.tokenizer(
            text,
            truncation=True,
            max_length=self.max_length,
            padding=False,
        )
        return {
            "input_ids": encoded["input_ids"],
            "attention_mask": encoded["attention_mask"],
        }


def compute_file_sha256(file_path: Path) -> str:
    digest = hashlib.sha256()
    with open(file_path, "rb") as handle:
        while True:
            chunk = handle.read(65536)
            if not chunk:
                break
            digest.update(chunk)
    return digest.hexdigest()


def count_words_streaming(file_path: Path) -> int:
    total = 0
    with open(file_path, "r", encoding="utf-8", errors="replace") as handle:
        for line in handle:
            total += len(line.split())
    return total


def iter_paragraph_refs(
    file_path: Path, min_paragraph_chars: int
):
    """Yield ParagraphRef slices lazily while streaming a UTF-8 .txt file line by line."""
    para_start: int | None = None
    para_end: int = 0
    char_buffer: list[str] = []

    def _build_ref() -> ParagraphRef | None:
        nonlocal para_start, char_buffer
        ref: ParagraphRef | None = None
        if para_start is not None and char_buffer:
            joined = "".join(char_buffer).strip()
            if len(joined) > min_paragraph_chars:
                ref = ParagraphRef(
                    file_path=file_path,
                    byte_start=para_start,
                    byte_end=para_end,
                )
        para_start = None
        char_buffer = []
        return ref

    try:
        with open(file_path, "rb") as handle:
            while True:
                offset = handle.tell()
                raw_line = handle.readline()
                if not raw_line:
                    break
                decoded = raw_line.decode("utf-8")
                if not decoded.strip():
                    ref = _build_ref()
                    if ref is not None:
                        yield ref
                    continue
                if para_start is None:
                    para_start = offset
                para_end = handle.tell()
                char_buffer.append(decoded)
            ref = _build_ref()
            if ref is not None:
                yield ref
    except UnicodeDecodeError as exc:
        raise DatasetValidationError(
            f"Dataset '{file_path.name}' is not valid UTF-8 text: {exc}"
        ) from exc


class DataProcessor:
    """Discovers, extracts (PDF), deduplicates, validates, tokenizes, and archives datasets."""

    def __init__(
        self, config: PipelineConfig, metadata_manager: MetadataManager
    ) -> None:
        self.config = config
        self.metadata_manager = metadata_manager

    def _collect_existing_trained_hashes(self) -> set[str]:
        hashes = self.metadata_manager.get_processed_hashes()
        if self.config.trained_data_dir.exists():
            for path in self.config.trained_data_dir.iterdir():
                if (
                    path.is_file()
                    and path.suffix.lower() in self.config.supported_extensions
                ):
                    hashes.add(compute_file_sha256(path))
        return hashes

    def scan_incoming(self) -> IncomingBatchScan:
        if not self.config.incoming_dir.exists():
            return IncomingBatchScan([], [], [])

        supported: list[Path] = []
        ignored: list[str] = []
        for entry in sorted(self.config.incoming_dir.iterdir(), key=lambda p: p.name):
            if entry.name.startswith(".") or entry.is_dir():
                continue
            if entry.suffix.lower() in self.config.supported_extensions:
                supported.append(entry)
            else:
                ignored.append(entry.name)

        if ignored:
            logger.warning(
                "Ignoring unsupported files in %s: %s",
                self.config.incoming_dir,
                ", ".join(ignored),
            )

        if not supported:
            return IncomingBatchScan([], [], ignored)

        known_hashes = self._collect_existing_trained_hashes()
        batch_hashes: set[str] = set()
        batch_content_hashes: set[str] = set()
        files_to_process: list[ValidatedDatasetFile] = []
        skipped_duplicates: list[str] = []
        total_paragraphs = 0

        for file_path in supported:
            if file_path.stat().st_size == 0:
                raise DatasetValidationError(
                    f"Incoming dataset '{file_path.name}' is empty (0 bytes)."
                )

            file_hash = compute_file_sha256(file_path)
            if file_hash in known_hashes or file_hash in batch_hashes:
                logger.info(
                    "Skipping duplicate dataset '%s' (sha256=%s...)",
                    file_path.name,
                    file_hash[:12],
                )
                skipped_duplicates.append(file_path.name)
                continue

            ext = file_path.suffix.lower()
            if ext == ".pdf":
                processed_txt_path = (
                    self.config.processed_dir
                    / f"{file_path.stem}_{file_hash[:8]}.txt"
                )
                try:
                    extraction = extract_pdf_to_text(
                        pdf_path=file_path,
                        output_txt_path=processed_txt_path,
                        min_paragraph_chars=self.config.min_paragraph_chars,
                        scanned_min_chars_per_page=self.config.scanned_pdf_min_chars_per_page,
                    )
                except PdfExtractionError:
                    raise

                content_hash = compute_file_sha256(extraction.extracted_txt_path)
                if (
                    content_hash in known_hashes
                    or content_hash in batch_content_hashes
                ):
                    logger.info(
                        "Skipping PDF '%s': extracted text duplicates an already-processed dataset.",
                        file_path.name,
                    )
                    skipped_duplicates.append(file_path.name)
                    continue

                refs = list(
                    iter_paragraph_refs(
                        extraction.extracted_txt_path,
                        self.config.min_paragraph_chars,
                    )
                )
                if not refs:
                    raise DatasetValidationError(
                        f"Extracted PDF '{file_path.name}' contains no valid paragraphs longer than "
                        f"{self.config.min_paragraph_chars} characters."
                    )

                batch_hashes.add(file_hash)
                batch_content_hashes.add(content_hash)
                files_to_process.append(
                    ValidatedDatasetFile(
                        path=file_path,
                        filename=file_path.name,
                        source_type="pdf",
                        sha256=file_hash,
                        content_sha256=content_hash,
                        paragraph_refs=refs,
                        word_count=extraction.extracted_word_count,
                        extracted_txt_path=extraction.extracted_txt_path,
                        num_pages=extraction.num_pages,
                        processing_status=extraction.status,
                    )
                )
                total_paragraphs += len(refs)
            else:
                refs = list(
                    iter_paragraph_refs(file_path, self.config.min_paragraph_chars)
                )
                if not refs:
                    raise DatasetValidationError(
                        f"Dataset '{file_path.name}' contains no valid paragraphs longer than "
                        f"{self.config.min_paragraph_chars} characters."
                    )

                word_count = count_words_streaming(file_path)
                batch_hashes.add(file_hash)
                batch_content_hashes.add(file_hash)
                files_to_process.append(
                    ValidatedDatasetFile(
                        path=file_path,
                        filename=file_path.name,
                        source_type="txt",
                        sha256=file_hash,
                        content_sha256=file_hash,
                        paragraph_refs=refs,
                        word_count=word_count,
                        extracted_txt_path=None,
                        num_pages=None,
                        processing_status="validated",
                    )
                )
                total_paragraphs += len(refs)

        if files_to_process and total_paragraphs < self.config.min_paragraphs_required:
            raise DatasetValidationError(
                f"Insufficient training data: found {total_paragraphs} valid paragraphs across "
                f"{len(files_to_process)} file(s), minimum required is {self.config.min_paragraphs_required}."
            )

        return IncomingBatchScan(
            files_to_process=files_to_process,
            skipped_duplicates=skipped_duplicates,
            ignored_unsupported=ignored,
        )

    def build_datasets(
        self,
        files_to_process: list[ValidatedDatasetFile],
        tokenizer: PreTrainedTokenizerBase,
        is_incremental: bool,
    ) -> PreparedDatasets:
        all_refs: list[ParagraphRef] = []
        for item in files_to_process:
            all_refs.extend(item.paragraph_refs)

        rng = random.Random(self.config.random_seed)
        shuffled = list(all_refs)
        rng.shuffle(shuffled)

        val_count = max(1, int(round(len(shuffled) * self.config.validation_ratio)))
        if val_count >= len(shuffled):
            val_count = 1
        valid_refs = shuffled[:val_count]
        train_refs = shuffled[val_count:]

        replay_count = 0
        if is_incremental and self.config.enable_replay and self.config.replay_ratio > 0:
            target_replay = min(
                self.config.max_replay_samples,
                max(1, int(round(len(train_refs) * self.config.replay_ratio))),
            )
            replay_refs = self._sample_replay_paragraphs(target_replay, rng)
            if replay_refs:
                train_refs = train_refs + replay_refs
                rng.shuffle(train_refs)
                replay_count = len(replay_refs)

        return PreparedDatasets(
            files_to_process=files_to_process,
            train_dataset=StreamingParagraphDataset(
                train_refs, tokenizer, self.config.max_length
            ),
            valid_dataset=StreamingParagraphDataset(
                valid_refs, tokenizer, self.config.max_length
            ),
            train_count=len(train_refs),
            valid_count=len(valid_refs),
            replay_count=replay_count,
        )

    def _sample_replay_paragraphs(
        self, target_count: int, rng: random.Random
    ) -> list[ParagraphRef]:
        """Reservoir-sample paragraphs from archived .txt files and trained PDF extractions."""
        if target_count <= 0:
            return []

        replay_sources: list[Path] = []
        seen_paths: set[Path] = set()

        if self.config.trained_data_dir.exists():
            for p in sorted(self.config.trained_data_dir.iterdir()):
                if p.is_file() and p.suffix.lower() == ".txt":
                    resolved = p.resolve()
                    seen_paths.add(resolved)
                    replay_sources.append(resolved)

        for p in self.metadata_manager.get_successful_extracted_files():
            resolved = p.resolve()
            if resolved not in seen_paths:
                seen_paths.add(resolved)
                replay_sources.append(resolved)

        if not replay_sources:
            return []

        reservoir: list[ParagraphRef] = []
        seen = 0
        for path in replay_sources:
            try:
                for ref in iter_paragraph_refs(
                    path, self.config.min_paragraph_chars
                ):
                    seen += 1
                    if len(reservoir) < target_count:
                        reservoir.append(ref)
                    else:
                        idx = rng.randint(0, seen - 1)
                        if idx < target_count:
                            reservoir[idx] = ref
            except DatasetValidationError:
                continue
        return reservoir

    def archive_datasets(
        self, files: list[ValidatedDatasetFile], version: int
    ) -> list[str]:
        """Move successfully trained datasets (.txt and .pdf) from data/incoming/ to data/trained_data/."""
        self.config.trained_data_dir.mkdir(parents=True, exist_ok=True)
        archived_names: list[str] = []

        for info in files:
            dest = self.config.trained_data_dir / info.filename
            if dest.exists():
                stem = info.path.stem
                suffix = info.path.suffix
                dest = self.config.trained_data_dir / f"{stem}_v{version:03d}{suffix}"
            shutil.move(str(info.path), str(dest))
            archived_names.append(dest.name)

        return archived_names
