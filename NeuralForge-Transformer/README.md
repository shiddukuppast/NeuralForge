# NeuralForge-Transformer — Automated Training Pipeline

Modular, versioned, and automated training pipeline for the **NeuralForge DistilGPT2** causal language model (`distilbert/distilgpt2`).

---

## Folder Structure

```text
NeuralForge-Transformer/
├── main.py                  # Pipeline orchestrator (single entry point)
├── config.py                # Centralized paths, hyperparameters, and replay settings
├── model_loader.py          # Loads distilbert/distilgpt2 or latest local checkpoint
├── data_processor.py        # Discovery, SHA-256 deduplication, streaming dataset, replay, archival
├── trainer.py               # Hugging Face Trainer execution (initial & incremental)
├── evaluator.py             # Validation loss & perplexity evaluation + baseline comparison
├── checkpoint_manager.py    # Versioned checkpoints, latest.json manifest, atomic final_model sync
├── metadata_manager.py      # Atomic JSON training history in data/trained_data/
├── train.py                 # Legacy standalone training script (preserved utility)
├── test.py                  # Standalone CLI inference test script (preserved utility)
├── Dataset/
│   └── data.txt             # Original V1 starter corpus
├── data/
│   ├── incoming/            # Drop new .txt corpora here before running main.py
│   └── trained_data/        # Archived processed datasets + training_history.json
└── Output/
    ├── checkpoints/         # Versioned checkpoints (version_001/, version_002/, ...)
    ├── final_model/         # Active promoted model loaded by the NeuralForge backend
    └── latest.json          # Metadata pointer to the currently promoted checkpoint
```

---

## How to Add Datasets

1. Prepare one or more UTF-8 plain-text `.txt` files with paragraphs separated by blank lines (`\n\n`).
2. Paragraphs must exceed `min_paragraph_chars` (`50` characters by default in `config.py`), and the batch must contain at least `min_paragraphs_required` (`3` paragraphs by default).
3. Place the `.txt` file(s) inside:
   ```text
   NeuralForge-Transformer/data/incoming/
   ```

---

## Running the Pipeline

From `NeuralForge-Transformer/` (or from any working directory using the repository `.venv`):

```bash
cd NeuralForge-Transformer
../.venv/bin/python main.py
```

### What `python main.py` Does

1. **Exclusive Locking**: Acquires `.pipeline.lock` so two pipeline runs cannot process the same files concurrently.
2. **Dataset Discovery & Deduplication**: Scans `data/incoming/*.txt`, validates UTF-8 and non-empty paragraphs, and skips files whose SHA-256 hash matches any prior successful run in `training_history.json` or file in `data/trained_data/`. If no new datasets exist, exits cleanly without training.
3. **Initial Training vs. Incremental Fine-Tuning**:
   - **No checkpoint exists**: Downloads/loads `distilbert/distilgpt2` and runs initial training (`num_train_epochs=5`, `learning_rate=5e-5`).
   - **Existing checkpoint exists**: Loads the latest valid checkpoint locally (`local_files_only=True` from `Output/latest.json`, `Output/checkpoints/version_*`, or legacy `Output/final_model`) and runs incremental fine-tuning (`incremental_epochs=3`, `incremental_learning_rate=3e-5`).
4. **Device Selection**: Uses Apple Silicon `mps` when available and compatible, `cuda` when available, or falls back to `cpu`.
5. **Catastrophic Forgetting Mitigation (Replay)**: When `enable_replay=True` during incremental fine-tuning, `data_processor.py` reservoir-samples up to `replay_ratio` (`25%`, capped at `max_replay_samples=200`) paragraphs from archived `.txt` files in `data/trained_data/` and mixes them into the **training** split only (keeping validation strictly on the new data).

---

## Checkpoint Versioning & Atomic Promotion

- Candidate models are trained and saved into temporary staging directories (`Output/.staging_version_XXX/`).
- Only after `evaluator.py` confirms a finite, healthy validation loss (`<= max_valid_eval_loss`) is the checkpoint atomically promoted to `Output/checkpoints/version_XXX/`.
- `Output/latest.json` is atomically updated (`os.replace`) to point to the promoted version.
- `Output/final_model/` is atomically swapped via a staging copy + backup rollback so the FastAPI backend always loads a complete, verified model.

---

## Training History & Logs

All training runs (both `"status": "success"` and `"status": "failed"`) are recorded in:

```text
NeuralForge-Transformer/data/trained_data/training_history.json
```

Each entry stores the version, dataset filename(s), SHA-256 hash(es), training type (`initial_training` or `incremental_fine_tuning`), source checkpoint, device, timestamps, hyperparameters, sample counts, `train_loss`, `validation_loss`, `validation_perplexity`, `previous_validation_loss`, checkpoint path, and status/error summary.

---

## Recovering From a Failed Training Run

- **Previous checkpoint is preserved**: Failed training or invalid evaluation never overwrites `Output/latest.json`, `Output/final_model/`, or previously promoted `Output/checkpoints/version_*` directories.
- **Incoming datasets stay in `data/incoming/`**: Datasets are moved to `data/trained_data/` **only** after successful evaluation and checkpoint promotion.
- **To recover**:
  1. Inspect `data/trained_data/training_history.json` and console logs for the `"error"` message.
  2. Fix or remove any invalid/empty `.txt` file in `data/incoming/`.
  3. Re-run `python main.py` — leftover `.staging_*` directories are automatically cleaned up on startup.
