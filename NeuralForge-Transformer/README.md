# NeuralForge-Transformer — Automated Training Pipeline

Modular, versioned, and automated training pipeline for the **NeuralForge DistilGPT2** causal language model (`distilbert/distilgpt2`), supporting both `.txt` and `.pdf` datasets.

---

## Folder Structure

```text
NeuralForge-Transformer/
├── main.py                  # Pipeline orchestrator (single entry point)
├── config.py                # Centralized paths, hyperparameters, PDF & replay settings
├── pdf_extractor.py         # Page-by-page PDF text extraction, cleaning, & OCR detection
├── model_loader.py          # Loads distilbert/distilgpt2 or latest local checkpoint
├── data_processor.py          # Discovery, PDF extraction, SHA-256 dedup, streaming dataset, replay, archival
├── trainer.py               # Hugging Face Trainer execution (initial & incremental)
├── evaluator.py             # Validation loss & perplexity evaluation + baseline comparison
├── checkpoint_manager.py    # Versioned checkpoints, latest.json manifest, atomic final_model sync
├── metadata_manager.py      # Atomic JSON training history in data/trained_data/
├── train.py                 # Legacy standalone training script (preserved utility)
├── test.py                  # Standalone CLI inference test script (preserved utility)
├── Dataset/
│   └── data.txt             # Original V1 starter corpus
├── data/
│   ├── incoming/            # Drop new .txt and .pdf datasets here before running main.py
│   ├── processed/           # Extracted and cleaned .txt files generated from incoming PDFs
│   └── trained_data/        # Archived original datasets + training_history.json
└── Output/
    ├── checkpoints/         # Versioned checkpoints (version_001/, version_002/, ...)
    ├── final_model/         # Active promoted model loaded by the NeuralForge backend
    └── latest.json          # Metadata pointer to the currently promoted checkpoint
```

---

## How to Add Datasets

1. Supported input formats in `data/incoming/`:
   - **Plain text (`.txt`)**: UTF-8 text with paragraphs separated by blank lines (`\n\n`).
   - **PDF documents (`.pdf`)**: Text-based PDFs (extracted page by page into `data/processed/` via `pypdf`).
2. Extracted/validated paragraphs must exceed `min_paragraph_chars` (`50` characters by default in `config.py`), and each training batch must yield at least `min_paragraphs_required` (`3` paragraphs).
3. Place `.txt` and/or `.pdf` files inside:
   ```text
   NeuralForge-Transformer/data/incoming/
   ```

### PDF Extraction & Limitations

- **Streaming page-by-page processing**: Large PDFs are read and written page by page into `data/processed/<name>_<hash8>.txt` without modifying or removing the original PDFs in `data/incoming/`.
- **Error & OCR handling**: Empty, corrupted, or encrypted PDFs raise explicit validation errors. Scanned image-only PDFs (or PDFs with embedded images and near-zero extractable text) are detected and rejected with a message indicating **OCR is required** before training.

---

## Running the Pipeline

From `NeuralForge-Transformer/`:

```bash
cd NeuralForge-Transformer
../.venv/bin/python3 main.py
```

### What `python3 main.py` Does

1. **Exclusive Locking**: Acquires `.pipeline.lock` so concurrent runs cannot process the same files.
2. **Dataset Discovery, PDF Extraction & Deduplication**: Scans `data/incoming/` for `.txt` and `.pdf` files, skips SHA-256 duplicates, extracts PDFs page by page into `data/processed/`, deduplicates extracted text content, and validates paragraph counts.
3. **Initial Training vs. Incremental Fine-Tuning**:
   - **No checkpoint exists**: Loads `distilbert/distilgpt2` and runs initial training (`num_train_epochs=5`, `learning_rate=5e-5`).
   - **Existing checkpoint exists**: Loads the latest valid checkpoint locally (`local_files_only=True`) and runs incremental fine-tuning (`incremental_epochs=3`, `incremental_learning_rate=3e-5`).
4. **Device Selection**: Uses Apple Silicon `mps` when available and compatible, `cuda` when available, or falls back to `cpu`.
5. **Catastrophic Forgetting Mitigation (Replay)**: When `enable_replay=True` during incremental fine-tuning, `data_processor.py` reservoir-samples paragraphs from archived `.txt` files and previously trained PDF extractions in `data/processed/`, mixing them into the **training** split only.
6. **Evaluation, Atomic Promotion & Archival**: Evaluates validation loss, atomically promotes `Output/checkpoints/version_XXX/`, updates `Output/latest.json` and `Output/final_model/`, moves original `.txt`/`.pdf` files to `data/trained_data/`, and records full dataset details (page count, word count, hashes) in `data/trained_data/training_history.json`.

---

## Recovering From a Failed Training Run

- **Previous checkpoint is preserved**: Failed validation, corrupted/scanned PDFs, or interrupted runs never overwrite `Output/latest.json`, `Output/final_model/`, or prior `Output/checkpoints/version_*` directories.
- **Incoming datasets stay in `data/incoming/`**: Original `.txt` and `.pdf` files are moved to `data/trained_data/` **only** after successful evaluation and promotion.
- **To recover**: Inspect `data/trained_data/training_history.json`, remove or OCR any flagged PDF in `data/incoming/`, and re-run `python3 main.py`.
