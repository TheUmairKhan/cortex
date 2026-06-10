"""
Conversations API Routes
========================

REST endpoints for conversation management and message streaming with PTC.
"""

import asyncio
import json
import time
from dataclasses import dataclass, field
from typing import Optional, List, Any

from fastapi import APIRouter, HTTPException, Request, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from db import get_db, SessionLocal
from services.conversation_store import (
    create_conversation,
    get_conversation,
    get_all_conversations,
    update_conversation_title,
    delete_conversation,
    add_message,
    get_messages,
    get_messages_with_execution,
    delete_messages_from_index,
)
from services.execution_store import save_execution_batch


# =============================================================================
# Execution Data Collector
# =============================================================================

def _current_time_ms() -> int:
    return int(time.time() * 1000)


@dataclass
class ExecutionCollector:
    """Collects execution data during streaming."""
    text_parts: list = field(default_factory=list)
    tool_calls: list = field(default_factory=list)
    code_results: list = field(default_factory=list)
    usage: Optional[dict] = None
    start_time: int = field(default_factory=_current_time_ms)

    def process_event(self, event: dict) -> None:
        """Process a streaming event and collect relevant data."""
        event_type = event.get("type")
        handler = getattr(self, f"_handle_{event_type}", None)
        if handler:
            handler(event)

    def _handle_text(self, event: dict) -> None:
        self.text_parts.append(event["content"])

    def _handle_tool_call(self, event: dict) -> None:
        self.tool_calls.append({
            "id": event.get("id", ""),
            "name": event.get("name", ""),
            "input": event.get("input", {}),
            "result": None,
            "error": False,
            "status": "running"
        })

    def _handle_tool_result(self, event: dict) -> None:
        tool_id = event.get("id")
        for tc in self.tool_calls:
            if tc["id"] == tool_id:
                tc["result"] = event.get("result")
                tc["error"] = event.get("error", False)
                tc["status"] = "completed"
                break

    def _handle_code_result(self, event: dict) -> None:
        # Mark the latest running code_execution tool call as completed
        for tc in reversed(self.tool_calls):
            if tc.get("name") == "code_execution" and tc.get("status") == "running":
                tc["status"] = "completed"
                tc["result"] = event.get("return_value")
                break

        self.code_results.append({
            "stdout": event.get("stdout"),
            "stderr": event.get("stderr"),
            "return_value": event.get("return_value")
        })

    def _handle_usage(self, event: dict) -> None:
        self.usage = {
            "input_tokens": event.get("input_tokens"),
            "output_tokens": event.get("output_tokens"),
            "total_tokens": (event.get("input_tokens") or 0) + (event.get("output_tokens") or 0)
        }

    def get_final_text(self) -> str:
        return "".join(self.text_parts)

    def has_execution_data(self) -> bool:
        return bool(self.tool_calls or self.code_results or self.usage)


def persist_assistant_message(db: Session, conversation_id: str, collector: ExecutionCollector) -> None:
    """Save assistant message and execution data to the database."""
    final_text = collector.get_final_text()
    if not final_text:
        return

    message = add_message(db, conversation_id, "assistant", final_text)

    if collector.has_execution_data():
        end_time = int(time.time() * 1000)
        metadata = {
            "start_time": collector.start_time,
            "end_time": end_time,
            **(collector.usage or {})
        }
        save_execution_batch(
            db,
            message.id,
            tool_calls=collector.tool_calls or None,
            code_results=collector.code_results or None,
            metadata=metadata if (collector.start_time or collector.usage) else None
        )

router = APIRouter(prefix="/conversations", tags=["conversations"])


class MessageRequest(BaseModel):
    """Request body for sending a message."""
    content: str


class EditMessageRequest(BaseModel):
    """Request body for editing a message."""
    index: int
    content: str


class ConversationCreate(BaseModel):
    """Request body for creating a conversation."""
    title: Optional[str] = None


class ConversationResponse(BaseModel):
    """Response model for a conversation."""
    id: str
    title: Optional[str]
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class ToolCallResponse(BaseModel):
    """Response model for a tool call."""
    id: str
    name: str
    input: Any = None
    result: Any = None
    error: bool = False
    status: str = "completed"


class CodeResultResponse(BaseModel):
    """Response model for a code execution result."""
    stdout: Optional[str] = None
    stderr: Optional[str] = None
    return_value: Any = None


class TokenUsageResponse(BaseModel):
    """Response model for token usage."""
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    total_tokens: Optional[int] = None


class ExecutionResponse(BaseModel):
    """Response model for execution data."""
    toolCalls: List[ToolCallResponse] = []
    codeResults: List[CodeResultResponse] = []
    startTime: Optional[int] = None
    endTime: Optional[int] = None
    tokens: Optional[TokenUsageResponse] = None


class MessageResponse(BaseModel):
    """Response model for a message."""
    role: str
    content: str
    execution: Optional[ExecutionResponse] = None


class ConversationWithMessages(BaseModel):
    """Response model for a conversation with its messages."""
    id: str
    title: Optional[str]
    created_at: str
    updated_at: str
    messages: List[MessageResponse]


def truncate_title(text: str, max_length: int = 50) -> str:
    """Truncate text to max_length, adding '...' if truncated."""
    if len(text) <= max_length:
        return text
    return text[:max_length] + "..."


@router.get("/", response_model=List[ConversationResponse])
async def list_conversations(db: Session = Depends(get_db)):
    """
    List all conversations, ordered by most recently updated.
    """
    conversations = get_all_conversations(db)
    return [
        ConversationResponse(
            id=conv.id,
            title=conv.title,
            created_at=conv.created_at.isoformat(),
            updated_at=conv.updated_at.isoformat()
        )
        for conv in conversations
    ]


@router.post("/", response_model=ConversationResponse)
async def create_new_conversation(
    request: ConversationCreate = ConversationCreate(),
    db: Session = Depends(get_db)
):
    """
    Create a new conversation.
    """
    conversation = create_conversation(db, title=request.title)
    return ConversationResponse(
        id=conversation.id,
        title=conversation.title,
        created_at=conversation.created_at.isoformat(),
        updated_at=conversation.updated_at.isoformat()
    )


def _build_message_response(m: dict) -> MessageResponse:
    """Build a MessageResponse from a message dict, including execution data if present."""
    execution = None
    if m.get("execution"):
        exec_data = m["execution"]
        tokens = None
        if exec_data.get("tokens"):
            tokens = TokenUsageResponse(**exec_data["tokens"])
        execution = ExecutionResponse(
            toolCalls=[ToolCallResponse(**tc) for tc in exec_data.get("toolCalls", [])],
            codeResults=[CodeResultResponse(**cr) for cr in exec_data.get("codeResults", [])],
            startTime=exec_data.get("startTime"),
            endTime=exec_data.get("endTime"),
            tokens=tokens
        )
    return MessageResponse(role=m["role"], content=m["content"], execution=execution)


@router.get("/{conversation_id}", response_model=ConversationWithMessages)
async def get_conversation_detail(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """
    Get a conversation with all its messages, including execution data.
    """
    try:
        conversation = get_conversation(db, conversation_id)
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")

        messages = get_messages_with_execution(db, conversation_id)

        return ConversationWithMessages(
            id=conversation.id,
            title=conversation.title,
            created_at=conversation.created_at.isoformat(),
            updated_at=conversation.updated_at.isoformat(),
            messages=[_build_message_response(m) for m in messages]
        )
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"Error in get_conversation_detail: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{conversation_id}")
async def delete_conversation_endpoint(
    conversation_id: str,
    db: Session = Depends(get_db)
):
    """
    Delete a conversation and all its messages.
    """
    deleted = delete_conversation(db, conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"deleted": True}


def prepare_conversation_for_message(
    db: Session,
    conversation_id: str,
    user_content: str
) -> list:
    """
    Prepare conversation for sending a message.

    - Validates conversation exists
    - Adds user message
    - Auto-generates title if needed
    - Returns message history for Claude
    """
    conversation = get_conversation(db, conversation_id)
    if not conversation:
        raise ValueError(f"Conversation {conversation_id} not found")

    add_message(db, conversation_id, "user", user_content)

    if not conversation.title:
        title = truncate_title(user_content)
        update_conversation_title(db, conversation_id, title)

    return get_messages(db, conversation_id)


def format_sse(data: dict) -> str:
    """Format data as an SSE event."""
    return f"data: {json.dumps(data)}\n\n"


async def stream_claude_response(claude_client, messages: list, conversation_id: str):
    """
    Stream Claude's response and persist the result.

    Yields SSE-formatted events and saves the final message to the database.
    """
    async_db = SessionLocal()
    try:
        collector = ExecutionCollector()

        async for event in claude_client.stream_response(messages):
            yield format_sse(event)
            collector.process_event(event)

        persist_assistant_message(async_db, conversation_id, collector)
        yield format_sse({"type": "done"})

    except asyncio.CancelledError:
        raise

    except Exception as e:
        yield format_sse({"type": "error", "content": f"Error: {str(e)}"})

    finally:
        async_db.close()


@router.post("/{conversation_id}/messages")
async def send_message(
    conversation_id: str,
    request: MessageRequest,
    http_request: Request,
    db: Session = Depends(get_db)
):
    """
    Send a user message and stream Claude's response via SSE.

    Returns:
        StreamingResponse with events:
            - {"type": "text", "content": "..."} - Text chunks
            - {"type": "tool_call", ...} - Tool invocations
            - {"type": "tool_result", ...} - Tool results
            - {"type": "code_result", ...} - Code execution results
            - {"type": "done"} - Completion signal
            - {"type": "error", "content": "..."} - Error message
    """
    try:
        messages = prepare_conversation_for_message(db, conversation_id, request.content)
        claude_client = http_request.app.state.claude_client

        return StreamingResponse(
            stream_claude_response(claude_client, messages, conversation_id),
            media_type="text/event-stream"
        )

    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.put("/{conversation_id}/messages")
async def edit_message(
    conversation_id: str,
    request: EditMessageRequest,
    http_request: Request,
    db: Session = Depends(get_db)
):
    """
    Edit a user message and regenerate the AI response.

    Deletes all messages from the given index onwards, adds the edited message,
    and streams a new Claude response via SSE.

    Args:
        conversation_id: The conversation ID
        request: EditMessageRequest with index and new content

    Returns:
        StreamingResponse with the same event types as send_message
    """
    from db.models import Message

    conversation = get_conversation(db, conversation_id)
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Find the message at the given index
    message = db.query(Message).filter(
        Message.conversation_id == conversation_id,
        Message.index == request.index
    ).first()

    if not message:
        raise HTTPException(status_code=404, detail=f"Message at index {request.index} not found")

    if message.role != "user":
        raise HTTPException(status_code=400, detail="Only user messages can be edited")

    # Delete all messages from this index onwards
    delete_messages_from_index(db, conversation_id, request.index)

    # Add the edited message
    add_message(db, conversation_id, "user", request.content)

    # Get updated message history and stream Claude's response
    messages = get_messages(db, conversation_id)
    claude_client = http_request.app.state.claude_client

    return StreamingResponse(
        stream_claude_response(claude_client, messages, conversation_id),
        media_type="text/event-stream"
    )
