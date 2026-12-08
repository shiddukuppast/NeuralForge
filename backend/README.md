# NeuralForge V1 Backend

Local FastAPI inference server for **NeuralForge V1**, powered by the fine-tuned **DistilGPT2** model in `NeuralForge-Transformer/Output/final_model` and backed by **MongoDB** for conversation persistence.

## Requirements

- Python 3.10–3.12
- MongoDB (local instance or MongoDB Atlas URI)
- Locally saved model directory at `../NeuralForge-Transformer/Output/final_model`

## Setup

1. Create a `.env` file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

2. Install dependencies (inside the repository `.venv` or a backend virtual environment):

   ```bash
   pip install -r requirements.txt
   ```

3. Start the server from `backend/`:

   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

4. Open interactive Swagger docs at `http://localhost:8000/docs`.

## Endpoints

- `GET /api/health` — API, MongoDB, and model status
- `GET /api/model/status` — Model load state, architecture, and device (`mps` / `cuda` / `cpu`)
- `GET /api/model/info` — Model metadata and supported generation settings
- `POST /api/chat` — Local DistilGPT2 text generation + MongoDB persistence
- `GET /api/conversations` — List saved conversations (newest first)
- `GET /api/conversations/{conversation_id}` — Fetch conversation and its messages
- `DELETE /api/conversations/{conversation_id}` — Delete conversation and its messages
