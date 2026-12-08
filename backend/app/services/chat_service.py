from __future__ import annotations

from app.models.inference import generate_response
from app.models.model_loader import model_manager
from app.schemas.chat import ChatRequest, ChatResponse
from app.services import conversation_service


def process_chat_request(payload: ChatRequest, owner_id: str) -> ChatResponse:
    """Validate ownership, generate local DistilGPT2 response, and persist to MongoDB."""
    # Ensure the local model is ready before writing to the database
    state = model_manager.get_state()

    if payload.conversation_id:
        conversation_service.get_conversation_doc(
            payload.conversation_id, owner_id=owner_id
        )
        conversation_id = payload.conversation_id
    else:
        title = conversation_service.derive_title_from_message(payload.message)
        created = conversation_service.create_conversation(
            title=title, owner_id=owner_id
        )
        conversation_id = created["id"]

    user_msg = conversation_service.save_message(
        conversation_id=conversation_id,
        owner_id=owner_id,
        role="user",
        content=payload.message,
    )

    assistant_text = generate_response(
        prompt=payload.message,
        generation_settings=payload.settings,
    )

    assistant_msg = conversation_service.save_message(
        conversation_id=conversation_id,
        owner_id=owner_id,
        role="assistant",
        content=assistant_text,
        generation_settings=payload.settings.model_dump(),
    )

    return ChatResponse(
        conversation_id=conversation_id,
        user_message=payload.message,
        assistant_message=assistant_text,
        model=state.model_name,
        user_message_id=user_msg["id"],
        assistant_message_id=assistant_msg["id"],
        created_at=assistant_msg["created_at"],
    )
