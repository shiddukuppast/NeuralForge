from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, chat, conversations, health, model
from app.core.config import settings
from app.core.database import db_manager
from app.models.model_loader import model_manager

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Startup: load local DistilGPT2 once and initialize MongoDB connectivity
    model_manager.load()
    db_manager.connect()
    try:
        yield
    finally:
        db_manager.close()
        model_manager.unload()


app = FastAPI(
    title="NeuralForge V1 API",
    version="1.0.0",
    description=(
        "Local FastAPI inference and MongoDB conversation persistence backend "
        "for NeuralForge V1 (DistilGPT2)."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(conversations.router, prefix="/api")
app.include_router(model.router, prefix="/api")
