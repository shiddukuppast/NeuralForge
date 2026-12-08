from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.api.dependencies import get_current_user, get_current_user_for_mutation
from app.core.database import DatabaseUnavailableError
from app.schemas.auth import UserOut
from app.schemas.conversation import ConversationDetail, ConversationSummary
from app.services import conversation_service
from app.services.conversation_service import (
    ConversationNotFoundError,
    InvalidConversationIdError,
)

router = APIRouter(prefix="/conversations", tags=["Conversations"])


@router.get("", response_model=list[ConversationSummary])
def list_all_conversations(
    current_user: UserOut = Depends(get_current_user),
) -> list[ConversationSummary]:
    """List conversations owned by the authenticated user, newest first."""
    try:
        docs = conversation_service.list_conversations(owner_id=current_user.id)
        return [ConversationSummary(**doc) for doc in docs]
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.get("/{conversation_id}", response_model=ConversationDetail)
def get_conversation(
    conversation_id: str,
    current_user: UserOut = Depends(get_current_user),
) -> ConversationDetail:
    """Retrieve a single owned conversation and all its persisted messages."""
    try:
        detail = conversation_service.get_conversation_with_messages(
            conversation_id, owner_id=current_user.id
        )
        return ConversationDetail(**detail)
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    current_user: UserOut = Depends(get_current_user_for_mutation),
) -> Response:
    """Delete an owned conversation and all associated messages."""
    try:
        conversation_service.delete_conversation(
            conversation_id, owner_id=current_user.id
        )
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except InvalidConversationIdError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)
        ) from exc
    except ConversationNotFoundError as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)
        ) from exc
    except DatabaseUnavailableError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
