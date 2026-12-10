from __future__ import annotations

import logging
import os
import re
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader
from pypdf.errors import PdfReadError

logger = logging.getLogger(__name__)

_PAGE_NUMBER_LINE_RE = re.compile(
    r"^\s*(?:page\s+)?\d{1,5}(?:\s*(?:/|of)\s*\d{1,5})?\s*$",
    re.IGNORECASE,
)
_HYPHEN_WRAP_RE = re.compile(r"([A-Za-z])-\n([a-z])")
_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_LIST_OR_HEADING_RE = re.compile(
    r"^(?:[-*•▪◦]|\d+[.)]|\([a-zA-Z0-9]+\)|#{1,6}\s|[A-Z][A-Z0-9\s\-:]{3,}$)"
)
_EQUATION_HINT_RE = re.compile(r"[=≈≠≤≥∑∏∫∂∇∈∀∃→←↔±×÷]|\\(?:frac|sum|int|alpha|beta|theta)")


class PdfExtractionError(ValueError):
    """Raised when a PDF is empty, encrypted, corrupted, or unreadable."""


class ScannedPdfError(PdfExtractionError):
    """Raised when a PDF appears to be scanned images and requires OCR."""


@dataclass(frozen=True)
class PdfExtractionResult:
    source_pdf_path: Path
    source_filename: str
    extracted_txt_path: Path
    num_pages: int
    extracted_word_count: int
    extracted_char_count: int
    paragraph_count: int
    status: str = "extracted"


def _page_has_images(page) -> bool:
    """Detect whether a PDF page embeds raster images via XObjects or pypdf images."""
    try:
        images = getattr(page, "images", None)
        if images and len(images) > 0:
            return True
    except Exception:
        pass

    try:
        resources = page.get("/Resources")
        if resources:
            res_obj = resources.get_object()
            xobjects = res_obj.get("/XObject")
            if xobjects:
                xobj_dict = xobjects.get_object()
                for obj in xobj_dict.values():
                    resolved = obj.get_object()
                    if resolved.get("/Subtype") == "/Image":
                        return True
    except Exception:
        pass

    return False


def _should_keep_line_break(prev_line: str, next_line: str) -> bool:
    """Preserve explicit breaks for headings, lists, and standalone equations."""
    if _LIST_OR_HEADING_RE.match(next_line) or _LIST_OR_HEADING_RE.match(prev_line):
        return True
    if _EQUATION_HINT_RE.search(prev_line) and len(prev_line) < 60:
        return True
    if _EQUATION_HINT_RE.search(next_line) and len(next_line) < 60:
        return True
    return False


def clean_extracted_page_text(raw_text: str) -> str:
    """
    Normalize PDF page text while preserving meaningful paragraphs,
    technical explanations, and mathematical expressions.
    """
    if not raw_text:
        return ""

    text = raw_text.replace("\r\n", "\n").replace("\r", "\n")
    text = _CONTROL_CHARS_RE.sub("", text)
    text = _HYPHEN_WRAP_RE.sub(r"\1\2", text)

    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]

    # Strip isolated page numbers only at the very top or bottom of a page
    while lines and not lines[0]:
        lines.pop(0)
    while lines and not lines[-1]:
        lines.pop()
    if lines and _PAGE_NUMBER_LINE_RE.match(lines[0]):
        lines.pop(0)
    if lines and _PAGE_NUMBER_LINE_RE.match(lines[-1]):
        lines.pop()

    # Reconstruct paragraphs from blank-line blocks
    blocks: list[list[str]] = []
    current_block: list[str] = []
    for line in lines:
        if not line:
            if current_block:
                blocks.append(current_block)
                current_block = []
        else:
            current_block.append(line)
    if current_block:
        blocks.append(current_block)

    cleaned_paragraphs: list[str] = []
    for block in blocks:
        merged_lines: list[str] = [block[0]]
        for nxt in block[1:]:
            prev = merged_lines[-1]
            if _should_keep_line_break(prev, nxt):
                merged_lines.append(nxt)
            else:
                merged_lines[-1] = f"{prev} {nxt}"
        paragraph = "\n".join(merged_lines).strip()
        if paragraph:
            cleaned_paragraphs.append(paragraph)

    return "\n\n".join(cleaned_paragraphs)


def extract_pdf_to_text(
    pdf_path: Path,
    output_txt_path: Path,
    min_paragraph_chars: int = 50,
    scanned_min_chars_per_page: int = 25,
) -> PdfExtractionResult:
    """
    Stream a PDF page by page, clean extracted text, detect scanned/empty/corrupted
    documents, and write paragraph-delimited UTF-8 text to output_txt_path.
    """
    if not pdf_path.is_file():
        raise PdfExtractionError(f"PDF file not found: '{pdf_path.name}'.")

    if pdf_path.stat().st_size == 0:
        raise PdfExtractionError(f"PDF '{pdf_path.name}' is empty (0 bytes).")

    try:
        reader = PdfReader(str(pdf_path))
    except (PdfReadError, OSError, ValueError, EOFError) as exc:
        raise PdfExtractionError(
            f"PDF '{pdf_path.name}' is corrupted or unreadable: {exc}"
        ) from exc

    if reader.is_encrypted:
        raise PdfExtractionError(
            f"PDF '{pdf_path.name}' is encrypted and cannot be extracted without decryption."
        )

    try:
        num_pages = len(reader.pages)
    except Exception as exc:
        raise PdfExtractionError(
            f"Failed to read pages from PDF '{pdf_path.name}': {exc}"
        ) from exc

    if num_pages == 0:
        raise PdfExtractionError(f"PDF '{pdf_path.name}' contains 0 pages.")

    output_txt_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_output = output_txt_path.with_suffix(".txt.tmp")

    total_words = 0
    total_chars = 0
    valid_paragraph_count = 0
    pages_with_images = 0
    wrote_any = False

    try:
        with open(tmp_output, "w", encoding="utf-8") as out_handle:
            for page_idx, page in enumerate(reader.pages):
                if _page_has_images(page):
                    pages_with_images += 1

                try:
                    raw_page_text = page.extract_text() or ""
                except Exception as exc:
                    logger.warning(
                        "Skipping unreadable page %d in '%s': %s",
                        page_idx + 1,
                        pdf_path.name,
                        exc,
                    )
                    continue

                cleaned_page = clean_extracted_page_text(raw_page_text)
                if not cleaned_page:
                    continue

                if wrote_any:
                    out_handle.write("\n\n")
                out_handle.write(cleaned_page)
                wrote_any = True

                total_chars += len(cleaned_page)
                total_words += len(cleaned_page.split())
                for para in cleaned_page.split("\n\n"):
                    if len(para.strip()) > min_paragraph_chars:
                        valid_paragraph_count += 1

            out_handle.flush()
            os.fsync(out_handle.fileno())
    except PdfReadError as exc:
        tmp_output.unlink(missing_ok=True)
        raise PdfExtractionError(
            f"PDF '{pdf_path.name}' is corrupted during page parsing: {exc}"
        ) from exc
    except Exception as exc:
        tmp_output.unlink(missing_ok=True)
        raise PdfExtractionError(
            f"Unexpected error extracting PDF '{pdf_path.name}': {exc}"
        ) from exc

    avg_chars_per_page = total_chars / max(1, num_pages)
    if total_chars == 0:
        tmp_output.unlink(missing_ok=True)
        if pages_with_images > 0:
            raise ScannedPdfError(
                f"PDF '{pdf_path.name}' appears to be a scanned image-only document "
                f"({num_pages} pages, {pages_with_images} page(s) with images, 0 extractable text characters). "
                "OCR is required before training."
            )
        raise PdfExtractionError(
            f"PDF '{pdf_path.name}' contains no extractable text ({num_pages} pages)."
        )

    if pages_with_images > 0 and avg_chars_per_page < scanned_min_chars_per_page:
        tmp_output.unlink(missing_ok=True)
        raise ScannedPdfError(
            f"PDF '{pdf_path.name}' appears to be a scanned PDF requiring OCR "
            f"({pages_with_images}/{num_pages} pages contain images, average {avg_chars_per_page:.1f} chars/page)."
        )

    os.replace(tmp_output, output_txt_path)

    logger.info(
        "Extracted '%s' (%d pages, %d words, %d valid paragraphs) -> %s",
        pdf_path.name,
        num_pages,
        total_words,
        valid_paragraph_count,
        output_txt_path.name,
    )

    return PdfExtractionResult(
        source_pdf_path=pdf_path,
        source_filename=pdf_path.name,
        extracted_txt_path=output_txt_path,
        num_pages=num_pages,
        extracted_word_count=total_words,
        extracted_char_count=total_chars,
        paragraph_count=valid_paragraph_count,
        status="extracted",
    )
