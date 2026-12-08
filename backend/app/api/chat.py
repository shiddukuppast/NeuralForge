from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.dependencies import get_current_user_for_mutation
from app.core.database import DatabaseUnavailableError
from app.core.rate_limit import enforce_rate_limit
from app.models.inference import GenerationFailedError, ModelBusyError
from app.models.model_loader import ModelNotLoadedError
from app.schemas.auth import UserOut
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import process_chat_request
from app.services.conversation_service import (
    ConversationNotFoundError,
    InvalidConversationIdError,
)

router = APIRouter(tags=["Chat"])


@router.post("/chat", response_model=ChatResponse)
def create_chat_completion(
    payload: ChatRequest,
    current_user: UserOut = Depends(get_current_user_for_mutation),
) -> ChatResponse:
    """Generate a local DistilGPT2 response and persist the turn in MongoDB for the authenticated user."""
    enforce_rate_limit(
        key=f"chat:user:{current_user.id}",
        max_requests=20,
        window_seconds=60,
        detail="Generation rate limit exceeded. Please wait before sending another prompt.",
    )
    try:
        return process_chat_request(payload, owner_id=current_user.id)
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except ModelNotLoadedError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except ModelBusyError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    except GenerationFailedError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(exc)
        ) from exc
