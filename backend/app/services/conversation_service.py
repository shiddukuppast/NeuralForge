from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from bson.errors import InvalidId
from pymongo import ASCENDING, DESCENDING

from app.core.database import db_manager


class InvalidConversationIdError(ValueError):
    """Raised when an ObjectId string is invalid."""


class ConversationNotFoundError(LookupError):
    """Raised when the conversation does not exist or is not owned by the caller."""


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def derive_title_from_message(message: str, max_length: int = 48) -> str:
    """Create a clean conversation title from the first user prompt."""
    collapsed = " ".join(message.strip().split())
    if not collapsed:
        return "New conversation"
    if len(collapsed) <= max_length:
        return collapsed
    clipped = collapsed[:max_length].rsplit(" ", 1)[0].strip()
    return f"{clipped or collapsed[:max_length]}..."


def validate_object_id(raw_id: str, label: str = "conversation ID") -> ObjectId:
    try:
        return ObjectId(raw_id)
    except (InvalidId, TypeError) as exc:
        raise InvalidConversationIdError(
            f"Invalid {label}: '{raw_id}'."
        ) from exc


def _serialize_conversation(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "title": doc["title"],
        "created_at": doc["created_at"],
        "updated_at": doc["updated_at"],
        "message_count": int(doc.get("message_count", 0)),
    }


def _serialize_message(doc: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": str(doc["_id"]),
        "conversation_id": str(doc["conversation_id"]),
        "role": doc["role"],
        "content": doc["content"],
        "created_at": doc["created_at"],
        "generation_settings": doc.get("generation_settings"),
    }


def create_conversation(title: str, owner_id: str) -> dict[str, Any]:
    owner_oid = validate_object_id(owner_id, label="user ID")
    now = _utc_now()
    doc = {
        "owner_id": owner_oid,
        "title": title,
        "created_at": now,
        "updated_at": now,
        "message_count": 0,
    }
    result = db_manager.conversations.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _serialize_conversation(doc)


def get_conversation_doc(conversation_id: str, owner_id: str) -> dict[str, Any]:
    conv_oid = validate_object_id(conversation_id, label="conversation ID")
    owner_oid = validate_object_id(owner_id, label="user ID")
    doc = db_manager.conversations.find_one(
        {"_id": conv_oid, "owner_id": owner_oid}
    )
    if doc is None:
        raise ConversationNotFoundError(
            f"Conversation '{conversation_id}' was not found."
        )
    return doc


def list_conversations(owner_id: str) -> list[dict[str, Any]]:
    owner_oid = validate_object_id(owner_id, label="user ID")
    cursor = db_manager.conversations.find({"owner_id": owner_oid}).sort(
        "updated_at", DESCENDING
    )
    return [_serialize_conversation(doc) for doc in cursor]


def get_conversation_with_messages(
    conversation_id: str, owner_id: str
) -> dict[str, Any]:
    conv_doc = get_conversation_doc(conversation_id, owner_id)
    msg_cursor = db_manager.messages.find(
        {"conversation_id": conv_doc["_id"]}
    ).sort("created_at", ASCENDING)
    serialized = _serialize_conversation(conv_doc)
    serialized["messages"] = [_serialize_message(msg) for msg in msg_cursor]
    return serialized


def save_message(
    conversation_id: str,
    owner_id: str,
    role: str,
    content: str,
    generation_settings: dict[str, Any] | None = None,
) -> dict[str, Any]:
    conv_oid = validate_object_id(conversation_id, label="conversation ID")
    owner_oid = validate_object_id(owner_id, label="user ID")
    now = _utc_now()

    update_result = db_manager.conversations.update_one(
        {"_id": conv_oid, "owner_id": owner_oid},
        {
            "$set": {"updated_at": now},
            "$inc": {"message_count": 1},
        },
    )
    if update_result.matched_count == 0:
        raise ConversationNotFoundError(
            f"Conversation '{conversation_id}' was not found."
        )

    msg_doc: dict[str, Any] = {
        "conversation_id": conv_oid,
        "role": role,
        "content": content,
        "created_at": now,
    }
    if generation_settings is not None:
        msg_doc["generation_settings"] = generation_settings

    result = db_manager.messages.insert_one(msg_doc)
    msg_doc["_id"] = result.inserted_id
    return _serialize_message(msg_doc)


def delete_conversation(conversation_id: str, owner_id: str) -> None:
    conv_oid = validate_object_id(conversation_id, label="conversation ID")
    owner_oid = validate_object_id(owner_id, label="user ID")
    conv_result = db_manager.conversations.delete_one(
        {"_id": conv_oid, "owner_id": owner_oid}
    )
    if conv_result.deleted_count == 0:
        raise ConversationNotFoundError(
            f"Conversation '{conversation_id}' was not found."
        )
    db_manager.messages.delete_many({"conversation_id": conv_oid})
