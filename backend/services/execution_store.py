"""
Execution Store Service
=======================

CRUD operations for tool call execution data persistence.
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
from sqlalchemy.orm import Session

from db.models import ToolCall, CodeResult, ExecutionMetadata


def save_execution_batch(
    db: Session,
    message_id: str,
    tool_calls: Optional[List[Dict[str, Any]]] = None,
    code_results: Optional[List[Dict[str, Any]]] = None,
    metadata: Optional[Dict[str, Any]] = None
) -> None:
    """
    Save execution data (tool calls, code results, metadata) for a message atomically.

    Args:
        db: Database session
        message_id: The message ID to associate execution data with
        tool_calls: List of tool call dicts with keys: id, name, input, result, error, status
        code_results: List of code result dicts with keys: stdout, stderr, return_value
        metadata: Dict with keys: start_time, end_time, input_tokens, output_tokens, total_tokens
    """
    # Save tool calls
    if tool_calls:
        for order, tc in enumerate(tool_calls):
            tool_call = ToolCall(
                message_id=message_id,
                tool_call_id=tc.get("id", ""),
                name=tc.get("name", ""),
                input=tc.get("input", {}),
                result=tc.get("result"),
                error=tc.get("error", False),
                status=tc.get("status", "completed"),
                execution_order=order
            )
            db.add(tool_call)

    # Save code results
    if code_results:
        for order, cr in enumerate(code_results):
            code_result = CodeResult(
                message_id=message_id,
                stdout=cr.get("stdout"),
                stderr=cr.get("stderr"),
                return_value=cr.get("return_value"),
                execution_order=order
            )
            db.add(code_result)

    # Save execution metadata
    if metadata:
        # Convert timestamps from milliseconds to datetime if provided
        start_time = None
        end_time = None
        if metadata.get("start_time"):
            start_time = datetime.fromtimestamp(metadata["start_time"] / 1000)
        if metadata.get("end_time"):
            end_time = datetime.fromtimestamp(metadata["end_time"] / 1000)

        exec_metadata = ExecutionMetadata(
            message_id=message_id,
            start_time=start_time,
            end_time=end_time,
            input_tokens=metadata.get("input_tokens"),
            output_tokens=metadata.get("output_tokens"),
            total_tokens=metadata.get("total_tokens")
        )
        db.add(exec_metadata)

    db.commit()


def get_execution_data(db: Session, message_id: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve all execution data for a message.

    Args:
        db: Database session
        message_id: The message ID to retrieve execution data for

    Returns:
        Dict with toolCalls, codeResults, and token/timing info, or None if no data
    """
    tool_calls = db.query(ToolCall).filter(
        ToolCall.message_id == message_id
    ).order_by(ToolCall.execution_order).all()

    code_results = db.query(CodeResult).filter(
        CodeResult.message_id == message_id
    ).order_by(CodeResult.execution_order).all()

    exec_metadata = db.query(ExecutionMetadata).filter(
        ExecutionMetadata.message_id == message_id
    ).first()

    # Return None if no execution data exists
    if not tool_calls and not code_results and not exec_metadata:
        return None

    result = {
        "toolCalls": [
            {
                "id": tc.tool_call_id,
                "name": tc.name,
                "input": tc.input,
                "result": tc.result,
                "error": tc.error,
                "status": tc.status
            }
            for tc in tool_calls
        ],
        "codeResults": [
            {
                "stdout": cr.stdout,
                "stderr": cr.stderr,
                "return_value": cr.return_value
            }
            for cr in code_results
        ]
    }

    if exec_metadata:
        if exec_metadata.start_time:
            result["startTime"] = int(exec_metadata.start_time.timestamp() * 1000)
        if exec_metadata.end_time:
            result["endTime"] = int(exec_metadata.end_time.timestamp() * 1000)
        if exec_metadata.input_tokens is not None or exec_metadata.output_tokens is not None:
            result["tokens"] = {
                "input_tokens": exec_metadata.input_tokens,
                "output_tokens": exec_metadata.output_tokens,
                "total_tokens": exec_metadata.total_tokens
            }

    return result
