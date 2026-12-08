# NeuralForge

**NeuralForge (V1)** is an educational, locally running conversational AI web application powered by a fine-tuned **DistilGPT2** causal language model. It combines a modern Next.js workspace with a FastAPI inference backend, per-user authentication, and MongoDB conversation persistence — running inference completely locally without external LLM APIs.

---

## Key Features

- **Local DistilGPT2 Inference**: Loads the locally fine-tuned Hugging Face `AutoModelForCausalLM` (`GPT2LMHeadModel`) once at FastAPI startup and generates responses locally using `torch.inference_mode()`.
- **Apple Silicon MPS Support**: Automatically selects Apple Silicon `mps` when available and compatible, falling back cleanly to `cuda` or `cpu`.
- **User Registration & Authentication**: Supports account signup, login, session verification (`/api/auth/me`), and logout (`/api/auth/logout`) using Argon2id password hashing and signed JWTs (`HttpOnly` cookie + Bearer token).
- **Per-User Conversation Isolation**: Every conversation in MongoDB is scoped to its authenticated `owner_id`, preventing cross-user access across listing, retrieval, chat continuation, and deletion.
- **Persistent Chat History**: Saves conversations and chronological messages in MongoDB (`conversations` and `messages` collections), with automatic title generation from the first prompt and delete confirmation.
- **Configurable Generation Settings**: Tune `temperature`, `max_new_tokens`, `top_k`, `top_p`, and `repetition_penalty` directly from the Settings page.
- **Live System & Model Telemetry**: Real-time backend health, MongoDB connection status, model load status, and inference device reporting on the Dashboard and Model Information pages.

---

## Screenshots

> Add screenshots of your running application to `docs/screenshots/` (or another folder of your choice) and replace the placeholders below with Markdown image embeds such as `![Dashboard](docs/screenshots/dashboard.png)`.

| View | Planned Screenshot | Instructions |
|---|---|---|
| **Dashboard Overview** | *Dashboard screenshot placeholder* | Capture `/dashboard` showing NeuralForge V1 status, device (`MPS` / `CPU`), and MongoDB connection. |
| **Chat Workspace** | *Chat interface screenshot placeholder* | Capture `/dashboard/chat` showing a prompt, DistilGPT2 response, and sidebar conversation history. |
| **Model Information** | *Model info screenshot placeholder* | Capture `/dashboard/model` showing live runtime status, architecture specs, and validation loss checkpoints. |
| **Generation Settings** | *Settings screenshot placeholder* | Capture `/dashboard/settings` showing sampling sliders (`temperature`, `max_new_tokens`, `top_k`, `top_p`, `repetition_penalty`). |
| **Sign In / Sign Up** | *Authentication screenshot placeholder* | Capture `/signin` or `/signup` showing the authentication workflow. |

---

## Technology Stack

| Layer | Technologies Used |
|---|---|
| **Frontend** | Next.js `16.4.6` (App Router), React `19`, TypeScript `5.7.3`, Tailwind CSS `4.3.3`, Motion, Lucide React |
| **Backend** | Python `3.12`, FastAPI `0.115.8`, Uvicorn `0.34.0`, Pydantic `2.10.6`, `python-dotenv`, `argon2-cffi`, `PyJWT`, `email-validator` |
| **AI / ML** | PyTorch, Hugging Face `transformers==4.48.3`, `tokenizers==0.21.0`, `safetensors==0.5.2`, `accelerate==1.3.0` |
| **Database** | MongoDB / MongoDB Atlas, `pymongo`, `certifi` (TLS CA bundle) |
| **Development Tools** | Swagger UI (`/docs`), npm / pnpm, Python `venv`, Git |

---

## Architecture

NeuralForge V1 separates the browser UI, REST API & auth layer, local PyTorch inference engine, and MongoDB persistence into cleanly decoupled modules:

```mermaid
flowchart LR
    User["Browser / Next.js Frontend (localhost:3000)"]
    API["FastAPI Backend (127.0.0.1:8000)"]
    Auth["Auth Service (Argon2id + JWT)"]
    Model["Local DistilGPT2 Engine (MPS / CUDA / CPU)"]
    DB[("MongoDB Atlas (neuralforge)")]

    User -- "HTTP + Credentials / JWT" --> API
    API -- "Signup / Login / Verify" --> Auth
    Auth -- "users collection" --> DB
    API -- "Verified owner_id + Prompt" --> Model
    Model -- "Generated Continuation" --> API
    API -- "conversations & messages" --> DB
```

---

## Project Structure

```text
NeuralForge/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth.py             # /api/auth/* signup, login, me, logout
│   │   │   ├── chat.py             # /api/chat generation endpoint
│   │   │   ├── conversations.py    # /api/conversations* CRUD endpoints
│   │   │   ├── dependencies.py     # JWT extraction, CSRF check, current-user dependency
│   │   │   ├── health.py           # /api/health status endpoint
│   │   │   └── model.py            # /api/model/status and /api/model/info
│   │   ├── core/
│   │   │   ├── config.py           # Environment-based backend settings
│   │   │   ├── database.py         # PyMongo client (certifi TLS) & index management
│   │   │   └── security.py         # Argon2id password hashing & JWT encode/decode
│   │   ├── models/
│   │   │   ├── inference.py        # torch.inference_mode() text generation
│   │   │   └── model_loader.py     # Startup DistilGPT2 loader & MPS/CUDA/CPU selection
│   │   ├── schemas/                # Pydantic request & response schemas
│   │   ├── services/               # Auth, chat, and ownership-scoped conversation services
│   │   └── main.py                 # FastAPI app, lifespan startup/shutdown, CORS
│   ├── .env.example
│   ├── README.md
│   └── requirements.txt
├── frontend/
│   ├── app/                        # Next.js App Router pages (/, /signin, /signup, /dashboard/*)
│   ├── components/neuralforge/     # Dashboard, Chat, Auth, Sidebar, Markdown & UI primitives
│   ├── context/                    # AuthProvider & ChatProvider (per-user isolated state)
│   ├── lib/                        # V1 model/training metadata & prompt defaults
│   ├── services/                   # Centralized API client, auth, and chat/health fetchers
│   ├── types/                      # TypeScript API & domain interfaces
│   ├── .env.example
│   └── package.json
├── NeuralForge-Transformer/
│   ├── Dataset/
│   │   └── data.txt                # Educational AI, ML, Deep Learning & IoT text corpus
│   ├── Output/
│   │   ├── checkpoint-*/           # Intermediate training checkpoints & trainer_state.json
│   │   └── final_model/            # Fine-tuned DistilGPT2 weights & tokenizer files
│   ├── test.py                     # Standalone CLI inference test script
│   └── train.py                    # Causal LM fine-tuning script
└── requirements.txt                # Root ML environment requirements
```

---

## How NeuralForge Works

1. **Authentication & Session Verification**: The user registers (`/signup`) or signs in (`/signin`). FastAPI hashes/verifies the password with Argon2id, issues a signed JWT, and sets an `HttpOnly` cookie alongside the bearer token response. On page refresh, the frontend calls `GET /api/auth/me` to verify the active session.
2. **Authenticated Request**: When the user sends a prompt from `/dashboard/chat`, the frontend calls `POST /api/chat` with `conversation_id` (or `null` for a new conversation), `message`, and generation `settings`.
3. **Authorization & Ownership Check**: FastAPI validates the JWT via `get_current_user_for_mutation`. If `conversation_id` is supplied, MongoDB checks `{"_id": conv_oid, "owner_id": owner_oid}` before generating or saving anything; otherwise a new conversation is created with `owner_id` set to the authenticated user's `_id`.
4. **Local Model Inference**: `inference.py` tokenizes the prompt with the saved GPT-2 BPE tokenizer, runs `model.generate(...)` inside `torch.inference_mode()` on `mps` / `cuda` / `cpu`, and slices off prompt tokens so the input is not repeated.
5. **Persistence & Response**: Both user and assistant messages are saved to MongoDB `messages`, the parent conversation's `updated_at` and `message_count` are updated, and the response is returned to the UI.
6. **Account Isolation**: Logging out (`POST /api/auth/logout`) or switching accounts clears the client session token and resets all in-memory conversation and message state in `ChatProvider`.

---

## Model Information

| Property | Value (Verified from Project Artifacts) |
|---|---|
| **Model Name** | DistilGPT2 |
| **Base Model** | `distilbert/distilgpt2` |
| **Architecture** | `GPT2LMHeadModel` (6 Transformer layers, 12 attention heads, 768 embedding dim, 1024 max positions, 50,257 vocab size, `float32`) |
| **Model Type** | Autoregressive causal language model |
| **Training Objective** | Next-token prediction (`DataCollatorForLanguageModeling(..., mlm=False)` in `train.py`) |
| **Training Dataset** | Plain-text educational AI, Machine Learning, Deep Learning, and IoT corpus (`NeuralForge-Transformer/Dataset/data.txt`, 361 lines, 176 paragraphs `> 50` chars) |
| **Data Split & Training** | 112 train / 28 validation / 36 test samples; `MAX_LENGTH = 128`, 5 epochs (280 steps), batch size 2, learning rate `5e-5` |
| **Recorded Losses** | Train loss: `4.4909` (step 5) → `2.9528` (step 280); validation `eval_loss` per epoch: `3.9500`, `3.9056`, `3.9361`, `3.9511`, `3.9793` |
| **Execution Devices** | Apple Silicon `mps` (when available), `cuda` (if available), or `cpu` |
| **Default Generation Settings** | `max_new_tokens=80`, `temperature=0.8`, `top_k=50`, `top_p=0.95`, `repetition_penalty=1.2` (matching `test.py`) |

> **Honest Expectations:** DistilGPT2 is a compact 6-layer causal text-completion model fine-tuned on a small educational prose corpus (`128`-token training sequences). It is designed for local ML experimentation and prompt continuation—it is **not** an instruction-tuned conversational assistant like modern large chat models.

---

## Installation and Setup (macOS)

### Prerequisites

- **macOS** (Apple Silicon supported via PyTorch MPS; Intel/CPU fallback supported)
- **Python 3.10 – 3.12**
- **Node.js 18+** and **npm** (or **pnpm**)
- **MongoDB Atlas** cluster (or a local MongoDB instance)
- Locally saved model directory at `NeuralForge-Transformer/Output/final_model`

### 1. Clone the Repository

```bash
git clone git@github.com:shiddukuppast/NeuralForge.git
cd NeuralForge
```

### 2. Backend Setup

Create and activate a Python virtual environment, then install backend dependencies:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt
```

Create `backend/.env` from the template:

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env` with your MongoDB Atlas URI, model path, and a strong random `JWT_SECRET`:
- For **MongoDB Atlas**, set `MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/?retryWrites=true&w=majority` (the backend automatically uses `certifi.where()` for TLS verification).
- Generate a secure `JWT_SECRET` locally:
  ```bash
  python3 -c "import secrets; print(secrets.token_urlsafe(48))"
  ```
- Confirm `MODEL_PATH=../NeuralForge-Transformer/Output/final_model` points to your saved model folder.

### 3. Frontend Setup

Install frontend dependencies and configure the API base URL:

```bash
cd frontend
npm install
cp .env.example .env.local
cd ..
```

Verify `frontend/.env.local` contains:

```env
NEXT_PUBLIC_API_BASE=http://127.0.0.1:8000
```

### 4. Run Backend and Frontend (Separate Terminals)

**Terminal 1 — Start FastAPI Backend:**

```bash
cd backend
../.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**Terminal 2 — Start Next.js Frontend:**

```bash
cd frontend
npm run dev
```

Open `http://localhost:3000` for the web application and `http://127.0.0.1:8000/docs` for interactive Swagger API documentation.

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Purpose | Example Placeholder |
|---|---|---|
| `MONGODB_URI` | MongoDB Atlas or local MongoDB connection string | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/` |
| `MONGODB_DB_NAME` | Target MongoDB database name (`MONGODB_DATABASE` is also accepted) | `neuralforge` |
| `BACKEND_HOST` | Host interface for Uvicorn | `0.0.0.0` |
| `BACKEND_PORT` | Port for the FastAPI server | `8000` |
| `MODEL_PATH` | Path to fine-tuned DistilGPT2 directory | `../NeuralForge-Transformer/Output/final_model` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:3000,http://127.0.0.1:3000` |
| `JWT_SECRET` | Secret key used to sign and verify JWTs (required) | `replace-with-a-strong-random-secret` |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiration lifetime in minutes | `60` |
| `AUTH_COOKIE_NAME` | Name of the `HttpOnly` session cookie | `neuralforge_access_token` |
| `AUTH_COOKIE_SECURE` | Set `true` in HTTPS production environments | `false` |
| `AUTH_COOKIE_SAMESITE` | Cookie `SameSite` policy (`lax`, `strict`, `none`) | `lax` |

### Frontend (`frontend/.env.local`)

| Variable | Purpose | Example Placeholder |
|---|---|---|
| `NEXT_PUBLIC_API_BASE` | Base URL for all backend API requests | `http://127.0.0.1:8000` |

---

## API Documentation

Interactive OpenAPI / Swagger documentation is enabled at **`/docs`** (e.g. `http://127.0.0.1:8000/docs`).

| Method | Endpoint | Auth Required | Purpose |
|---|---|---|---|
| `GET` | `/api/health` | No | Reports API status, MongoDB connectivity, and model load status |
| `POST` | `/api/auth/signup` | No | Registers a new user (`201`), hashes password with Argon2id, sets `HttpOnly` cookie, returns JWT |
| `POST` | `/api/auth/login` | No | Authenticates user credentials (`200`), sets `HttpOnly` cookie, returns JWT |
| `GET` | `/api/auth/me` | Yes | Verifies JWT/cookie and returns the authenticated user's safe profile (`401` if invalid) |
| `POST` | `/api/auth/logout` | Cookie CSRF checked | Clears the `HttpOnly` auth cookie |
| `POST` | `/api/chat` | Yes | Validates ownership, runs local DistilGPT2 generation, persists user & assistant messages |
| `GET` | `/api/conversations` | Yes | Lists conversations owned by the authenticated user, sorted by `updated_at` descending |
| `GET` | `/api/conversations/{conversation_id}` | Yes | Retrieves an owned conversation and its messages (`404` if missing or owned by another user) |
| `DELETE` | `/api/conversations/{conversation_id}` | Yes | Deletes an owned conversation and its messages (`204`), returning `404` otherwise |
| `GET` | `/api/model/status` | No | Returns model load state, architecture, execution device, and relative model directory |
| `GET` | `/api/model/info` | No | Returns DistilGPT2 metadata and supported generation parameter ranges |

---

## Security

- **Password Hashing**: Passwords are never stored or returned in plain text; they are hashed with **Argon2id** (`argon2-cffi`) before storage in `neuralforge.users` with a unique index on normalized lowercase email addresses.
- **Session & Token Validation**: Protected endpoints verify signed JWTs (from `Authorization: Bearer` headers or `HttpOnly` cookies) via `get_current_user` / `get_current_user_for_mutation`, rejecting unauthenticated or expired tokens with `401 Unauthorized`.
- **Conversation Ownership & IDOR Prevention**: Every conversation stores `owner_id` (`ObjectId` derived strictly from the validated JWT). All MongoDB queries filter by both `_id` and `owner_id`, returning `404 Not Found` for nonexistent or cross-user IDs.
- **Cookie & CORS Protections**: Credentialed CORS restricts origins to `CORS_ALLOWED_ORIGINS`, and cookie-authenticated mutating requests verify `Origin` / `X-Requested-With` headers against CSRF.
- **Secret Management**: `MONGODB_URI` and `JWT_SECRET` are loaded exclusively from backend environment variables and are never exposed to Next.js or returned by API responses.
- **Stateless Logout Note**: `POST /api/auth/logout` clears the `HttpOnly` cookie and the frontend clears `sessionStorage`, though stateless JWTs remain valid until `ACCESS_TOKEN_EXPIRE_MINUTES` expires if copied elsewhere.

---

## Current Limitations

- **Small Model Capacity**: DistilGPT2 is a lightweight 6-layer model with noticeably lower coherence and reasoning ability than modern multi-billion-parameter LLMs.
- **Continuation Behavior**: Fine-tuned with causal next-token prediction on explanatory prose (`128`-token sequence truncation), so responses behave as text continuations rather than instruction-following chat answers.
- **Limited Domain Scope**: Knowledge reflects only DistilGPT2 pretraining and the 176-paragraph AI, ML, Deep Learning, and IoT starter corpus.
- **No RAG in V1**: Retrieval-Augmented Generation, Qdrant vector search, embeddings, and PDF/document uploads are intentionally excluded from V1.

---

## Future Roadmap (Planned)

- Instruction fine-tuning / chat alignment for stronger question-answering quality
- Improved multi-turn conversational context formatting
- Retrieval-Augmented Generation (RAG) integration with vector storage
- Document upload and document-grounded question answering
- Support for selecting and comparing multiple local models
- Automated model evaluation and perplexity/latency benchmarking

---

## Contributing and License

### Contributing

1. Fork the repository and create a feature branch.
2. Keep frontend, backend, and model scripts cleanly separated and never commit `.env` files or credentials.
3. Verify TypeScript checks (`cd frontend && npx tsc --noEmit`) and backend tests before opening a pull request.

### License

No `LICENSE` file is currently present in this repository; the software license has not yet been specified.

---

## Author

Maintained as part of the **NeuralForge** educational AI engineering project (`shiddukuppast/NeuralForge`).
