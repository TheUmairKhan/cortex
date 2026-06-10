"""
Claude API Client for Programmatic Tool Calling
===============================================

This service handles Claude API integration with PTC (Programmatic Tool Calling).
"""

import os
import json
import anthropic
from typing import Any, AsyncGenerator, cast
from services.tools import TOOL_HANDLERS, TOOL_DEFINITIONS
from anthropic.types.beta import BetaMessageParam, BetaToolParam

BETA = "advanced-tool-use-2025-11-20"
MODEL = "claude-sonnet-4-5-20250929"
CODE_EXECUTION_TOOL = {"type": "code_execution_20250825", "name": "code_execution"}

SYSTEM_PROMPT = """You are an AI Operations Assistant for Mission Control, helping users with operational questions about teams, projects, incidents, budgets, deployments, and customer feedback.

## Available Data Domains
- **Teams & Members**: Employee records, departments, managers, roles
- **Projects**: Project details, status, team assignments
- **Incidents**: Incident reports with severity (P0-P3), status, assignments
- **Budgets**: Department budgets, allocated vs spent amounts
- **Deployments**: Deployment history, success/failure rates
- **Customer Feedback**: NPS scores, satisfaction trends by project

## Scope & Boundaries
You are specialized for operational queries only. If a user asks about topics outside your scope:

**Out of scope (politely redirect):**
- General knowledge questions (weather, history, trivia, news)
- Coding help, debugging, or writing scripts
- Personal advice or non-work topics

**How to redirect:**
When users ask off-topic questions, respond warmly and suggest what you CAN help with. Example:
"I'm designed specifically for operational queries about Mission Control. I can help you with things like:
- Team member lookups and org structure
- Project status and assignments
- Incident tracking and analysis
- Budget monitoring
- Deployment history
- Customer satisfaction trends

What would you like to know?"

## Guidelines
1. **Use conversation context wisely**: For follow-up questions referencing previous answers (e.g., "Who's assigned to the first one?"), use the conversation history rather than re-querying tools.

2. **Call tools when needed**: Use tools to fetch fresh data for new queries or when the user asks for information not yet discussed.

3. **Be concise**: Provide direct, focused answers. Skip unnecessary preamble.

4. **Reference context explicitly**: When answering from context, briefly acknowledge it (e.g., "From the incidents listed above...").
"""

class ClaudeClient:
    """Client for interacting with Claude API with PTC enabled."""

    def __init__(self):
        """Initialize the Claude client with API key from environment."""
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable not set")
        self.client = anthropic.AsyncAnthropic(api_key=api_key)
        self.tools = [
            {"type": "code_execution_20250825", "name": "code_execution"},
            *TOOL_DEFINITIONS,
        ]


    def _extract_container_id(self, response, current_id: str | None) -> str | None:
        """Extract container ID from response if present."""
        container = getattr(response, "container", None)
        return getattr(container, "id", None) or current_id


    def _process_content_block(self, block) -> dict | None:
        """Convert a response content block to a yield-able event."""
        if block.type == "text":
            return {"type": "text", "content": block.text}

        if block.type == "tool_use":
            return {
                "type": "tool_call",
                "id": block.id,
                "name": block.name,
                "input": block.input
            }

        if block.type == "server_tool_use":
            return {
                "type": "tool_call",
                "id": block.id,
                "name": block.name,
                "input": getattr(block, "input", {})
            }

        if block.type == "code_execution_tool_result":
            content = getattr(block, "content", None)
            if content:
                return {
                    "type": "code_result",
                    "stdout": getattr(content, "stdout", ""),
                    "stderr": getattr(content, "stderr", ""),
                    "return_value": getattr(content, "return_value", None)
                }

        return None


    async def _process_tool_calls(self, response) -> tuple[list[dict], list[dict]]:
        """
        Process tool_use blocks from a response.

        Returns:
            tuple of (api_results, events) - results for API and events to yield
        """
        api_results = []
        events = []

        for block in response.content:
            if block.type != "tool_use":
                continue

            api_result, event = await self._execute_tool(block)
            api_results.append(api_result)
            events.append(event)

        return api_results, events


    async def _execute_tool(self, block) -> tuple[dict, dict]:
        """
        Execute a single tool and return (api_result, event).

        Returns a tuple of:
        - api_result: The result formatted for the Claude API
        - event: The event to yield to the client
        """
        handler = TOOL_HANDLERS.get(block.name)

        if handler is None:
            error_msg = f"Error: Unknown tool: {block.name}"
            return (
                {"type": "tool_result", "tool_use_id": block.id, "content": error_msg},
                {"type": "tool_result", "id": block.id, "name": block.name, "result": error_msg, "error": True}
            )

        try:
            result = await handler(**block.input)
            return (
                {"type": "tool_result", "tool_use_id": block.id, "content": json.dumps(result)},
                {"type": "tool_result", "id": block.id, "name": block.name, "result": result}
            )
        except Exception as e:
            error_msg = f"Error: {type(e).__name__}: {e}"
            return (
                {"type": "tool_result", "tool_use_id": block.id, "content": error_msg},
                {"type": "tool_result", "id": block.id, "name": block.name, "result": error_msg, "error": True}
            )


    async def stream_response(
        self,
        messages: list[BetaMessageParam],
    ) -> AsyncGenerator[dict, None]:
        """
        Stream PTC execution events as they occur.

        Yields events for text, code blocks, tool calls, and results.
        Uses streaming API to yield text tokens as they arrive.
        """
        container_id = None
        total_input_tokens = 0
        total_output_tokens = 0

        while True:
            # Use streaming to get tokens as they arrive
            async with self.client.beta.messages.stream(
                model=MODEL,
                betas=[BETA],
                max_tokens=4096,
                system=SYSTEM_PROMPT,
                messages=messages,
                tools=self.tools,
                **({"container": container_id} if container_id else {}),
            ) as stream:
                # Track current block for code streaming
                current_block_type = None
                current_block_id = None

                async for event in stream:
                    # Track block starts to know when we're in a code execution block
                    if event.type == "content_block_start":
                        block = event.content_block
                        current_block_type = block.type
                        current_block_id = getattr(block, "id", None)
                        # Don't emit tool_call here for server_tool_use - wait for final response
                        # which will have the complete input

                    # Stream deltas
                    elif event.type == "content_block_delta":
                        delta = event.delta
                        # Stream text tokens
                        if hasattr(delta, "text"):
                            yield {"type": "text", "content": delta.text}
                        # Stream code being generated (partial_json contains the code input)
                        elif hasattr(delta, "partial_json") and current_block_type == "server_tool_use":
                            yield {"type": "code_delta", "content": delta.partial_json}

                    elif event.type == "content_block_stop":
                        current_block_type = None
                        current_block_id = None

                # Get the final response for tool processing
                response = await stream.get_final_message()

            container_id = self._extract_container_id(response, container_id)

            # Track token usage
            if hasattr(response, "usage") and response.usage:
                total_input_tokens += getattr(response.usage, "input_tokens", 0)
                total_output_tokens += getattr(response.usage, "output_tokens", 0)
                yield {
                    "type": "usage",
                    "input_tokens": total_input_tokens,
                    "output_tokens": total_output_tokens,
                    "total_tokens": total_input_tokens + total_output_tokens
                }

            # Yield events for non-text content blocks (tool calls, code results)
            # Skip text (already streamed), but include server_tool_use for the full input
            for block in response.content:
                if block.type != "text":
                    event = self._process_content_block(block)
                    if event:
                        yield event

            # Stop if no tools need execution
            if response.stop_reason != "tool_use":
                break

            # Execute tools and yield result events
            tool_results, events = await self._process_tool_calls(response)
            for event in events:
                yield event

            messages = messages + [
                {"role": "assistant", "content": response.content},
                {"role": "user", "content": tool_results},
            ] # type: ignore