from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class GenerationSettings(BaseModel):
    max_new_tokens: int = Field(default=80, ge=1, le=512)
    temperature: float = Field(default=0.8, ge=0.1, le=2.0)
    top_k: int = Field(default=50, ge=0, le=500)
    top_p: float = Field(default=0.95, gt=0.0, le=1.0)
    repetition_penalty: float = Field(default=1.2, ge=1.0, le=3.0)


class ChatRequest(BaseModel):
    conversation_id: str | None = Field(default=None)
    message: str = Field(..., min_length=1, max_length=4000)
    settings: GenerationSettings = Field(default_factory=GenerationSettings)

    @field_validator("message")
    @classmethod
    def validate_non_empty_message(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Message cannot be empty or whitespace only.")
        return trimmed


class ChatResponse(BaseModel):
    conversation_id: str
    user_message: str
    assistant_message: str
    model: str
    user_message_id: str
    assistant_message_id: str
    created_at: datetime
