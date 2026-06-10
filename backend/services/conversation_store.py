"""
Database-Backed Conversation Store
==================================

SQLAlchemy-based storage for conversation persistence.
"""

from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from db.models import Conversation, Message
from services.execution_store import get_execution_data


def create_conversation(db: Session, title: Optional[str] = None) -> Conversation:
    """
    Create a new conversation and return it.
    """
    conversation = Conversation(title=title)
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


def get_conversation(db: Session, conversation_id: str) -> Optional[Conversation]:
    """
    Get a single conversation by ID.
    """
    return db.query(Conversation).filter(Conversation.id == conversation_id).first()


def get_all_conversations(db: Session) -> List[Conversation]:
    """
    Get all conversations, ordered by updated_at descending.
    """
    return db.query(Conversation).order_by(Conversation.updated_at.desc()).all()


def update_conversation_title(db: Session, conversation_id: str, title: str) -> Optional[Conversation]:
    """
    Update a conversation's title.
    """
    conversation = get_conversation(db, conversation_id)
    if conversation:
        conversation.title = title
        conversation.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(conversation)
    return conversation


def delete_conversation(db: Session, conversation_id: str) -> bool:
    """
    Delete a conversation and all its messages (cascade).
    """
    conversation = get_conversation(db, conversation_id)
    if conversation:
        db.delete(conversation)
        db.commit()
        return True
    return False


def add_message(db: Session, conversation_id: str, role: str, content: str) -> Message:
    """
    Add a message to a conversation.

    Args:
        db: Database session
        conversation_id: The conversation ID
        role: The message role ("user" or "assistant")
        content: The message content

    Returns:
        The created Message object
    """
    conversation = get_conversation(db, conversation_id)
    if not conversation:
        raise ValueError(f"Conversation {conversation_id} not found")

    # Get the next index for this conversation
    max_index = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).count()

    message = Message(
        conversation_id=conversation_id,
        role=role,
        content=content,
        index=max_index
    )
    db.add(message)

    # Update conversation timestamp
    conversation.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(message)
    return message


def get_messages(db: Session, conversation_id: str) -> List[dict]:
    """
    Get all messages for a conversation in the format expected by Claude API.
    """
    conversation = get_conversation(db, conversation_id)
    if not conversation:
        raise ValueError(f"Conversation {conversation_id} not found")

    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(Message.index).all()

    return [{"role": msg.role, "content": msg.content} for msg in messages]


def delete_messages_from_index(db: Session, conversation_id: str, from_index: int) -> int:
    """
    Delete all messages with index >= from_index for a conversation.
    Cascade deletes execution data (tool calls, code results, metadata).

    Args:
        db: Database session
        conversation_id: The conversation ID
        from_index: Delete messages with index >= this value

    Returns:
        Number of messages deleted
    """
    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id,
        Message.index >= from_index
    ).all()

    count = len(messages)
    for msg in messages:
        db.delete(msg)

    db.commit()
    return count


def get_messages_with_execution(db: Session, conversation_id: str) -> List[dict]:
    """
    Get all messages for a conversation with their execution data.

    Returns messages in format:
    {
        "role": "assistant",
        "content": "...",
        "execution": {  # Only present for messages with execution data
            "toolCalls": [...],
            "codeResults": [...],
            "startTime": timestamp,
            "endTime": timestamp,
            "tokens": {...}
        }
    }
    """
    conversation = get_conversation(db, conversation_id)
    if not conversation:
        raise ValueError(f"Conversation {conversation_id} not found")

    messages = db.query(Message).filter(
        Message.conversation_id == conversation_id
    ).order_by(Message.index).all()

    result = []
    for msg in messages:
        msg_dict = {"role": msg.role, "content": msg.content}

        # Only fetch execution data for assistant messages
        if msg.role == "assistant":
            execution = get_execution_data(db, msg.id)
            if execution:
                msg_dict["execution"] = execution

        result.append(msg_dict)

    return result
