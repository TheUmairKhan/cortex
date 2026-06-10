"""
SQLAlchemy Models
=================

Database models for conversation and message persistence.
"""

from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, JSON, Boolean
from sqlalchemy.orm import relationship
import uuid

from db.database import Base


def generate_uuid():
    return str(uuid.uuid4())


class Conversation(Base):
    """Conversation model for storing chat sessions."""

    __tablename__ = "conversations"

    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    extra_metadata = Column(JSON, nullable=False, default=dict)

    # Relationship to messages with cascade delete
    messages = relationship(
        "Message",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="Message.index"
    )


class Message(Base):
    """Message model for storing individual messages in a conversation."""

    __tablename__ = "messages"

    id = Column(String, primary_key=True, default=generate_uuid)
    conversation_id = Column(String, ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    extra_metadata = Column(JSON, nullable=False, default=dict)
    index = Column(Integer, nullable=False)  # Message order within conversation
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationship back to conversation
    conversation = relationship("Conversation", back_populates="messages")

    # Relationships for execution data
    tool_calls = relationship(
        "ToolCall",
        back_populates="message",
        cascade="all, delete-orphan",
        order_by="ToolCall.execution_order"
    )
    code_results = relationship(
        "CodeResult",
        back_populates="message",
        cascade="all, delete-orphan",
        order_by="CodeResult.execution_order"
    )
    execution_metadata = relationship(
        "ExecutionMetadata",
        back_populates="message",
        cascade="all, delete-orphan",
        uselist=False
    )


class ToolCall(Base):
    """Tool call record for storing PTC tool invocations."""

    __tablename__ = "tool_calls"

    id = Column(String, primary_key=True, default=generate_uuid)
    message_id = Column(String, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    tool_call_id = Column(String, nullable=False)  # ID from Claude API
    name = Column(String(100), nullable=False)
    input = Column(JSON, nullable=False)
    result = Column(JSON, nullable=True)
    error = Column(Boolean, default=False)
    status = Column(String(20), default="completed")
    execution_order = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    message = relationship("Message", back_populates="tool_calls")


class CodeResult(Base):
    """Code execution result for storing PTC code outputs."""

    __tablename__ = "code_results"

    id = Column(String, primary_key=True, default=generate_uuid)
    message_id = Column(String, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False)
    stdout = Column(Text, nullable=True)
    stderr = Column(Text, nullable=True)
    return_value = Column(JSON, nullable=True)
    execution_order = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    message = relationship("Message", back_populates="code_results")


class ExecutionMetadata(Base):
    """Execution metadata for storing timing and token usage."""

    __tablename__ = "execution_metadata"

    id = Column(String, primary_key=True, default=generate_uuid)
    message_id = Column(String, ForeignKey("messages.id", ondelete="CASCADE"), nullable=False, unique=True)
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    input_tokens = Column(Integer, nullable=True)
    output_tokens = Column(Integer, nullable=True)
    total_tokens = Column(Integer, nullable=True)

    message = relationship("Message", back_populates="execution_metadata")
