/**
 * Chat API Client
 * ===============
 *
 * Handles communication with the Claude PTC backend via REST and SSE.
 *
 * Two types of operations:
 * 1. REST endpoints - CRUD for conversations (create, list, get, delete)
 * 2. SSE streaming  - Real-time message streaming with tool execution events
 */

export class ChatClient {
  constructor(apiUrl) {
    this.apiUrl = apiUrl;
  }

  // ===========================================================================
  // Conversation CRUD Operations
  // ===========================================================================

  async createConversation() {
    const res = await fetch(`${this.apiUrl}/conversations/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`Failed to create conversation: ${res.statusText}`);
    }

    return res.json();
  }

  async getConversations() {
    const res = await fetch(`${this.apiUrl}/conversations/`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`Failed to get conversations: ${res.statusText}`);
    }

    return res.json();
  }

  async getConversation(conversationId) {
    const res = await fetch(`${this.apiUrl}/conversations/${conversationId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`Failed to get conversation: ${res.statusText}`);
    }

    return res.json();
  }

  async deleteConversation(conversationId) {
    const res = await fetch(`${this.apiUrl}/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!res.ok) {
      throw new Error(`Failed to delete conversation: ${res.statusText}`);
    }

    return res.json();
  }

  // ===========================================================================
  // SSE Message Streaming
  // ===========================================================================

  /**
   * Send a message and receive streaming events via SSE.
   *
   * Event types from backend:
   *   - text        : Claude's text response (may arrive in chunks)
   *   - tool_call   : Claude wants to call a tool (id, name, input)
   *   - tool_result : Result from tool execution (id, name, result, error?)
   *   - code_delta  : Streaming code being written by Claude
   *   - code_result : Result from code execution (stdout, stderr, return_value)
   *   - usage       : Token usage stats (input_tokens, output_tokens, total_tokens)
   *   - done        : Stream complete
   *   - error       : Error occurred
   *
   * @returns {{ abort: () => void }} Call abort() to cancel the request
   */
  sendMessage(conversationId, content, callbacks) {
    const { onError, onAbort } = callbacks;
    const abortController = new AbortController();

    const execute = async () => {
      try {
        // Start the SSE stream
        const res = await fetch(
          `${this.apiUrl}/conversations/${conversationId}/messages`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content }),
            signal: abortController.signal
          }
        );

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        // Set up stream reading
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        // Read chunks from the stream
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          // Decode chunk and add to buffer
          buffer += decoder.decode(value, { stream: true });

          // SSE events are separated by double newlines
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';  // Keep incomplete event in buffer

          // Process complete events
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;

            const eventData = line.slice(6);  // Remove 'data: ' prefix

            try {
              const event = JSON.parse(eventData);
              this._dispatchEvent(event, callbacks);
            } catch (parseError) {
              console.error('Failed to parse SSE event:', parseError);
            }
          }
        }
      } catch (error) {
        // AbortError means user cancelled - not a real error
        if (error.name === 'AbortError') {
          onAbort?.();
        } else {
          onError?.(error);
        }
      }
    };

    // Start streaming (non-blocking)
    execute();

    // Return abort handle
    return {
      abort: () => abortController.abort()
    };
  }

  /**
   * Edit a message and receive streaming events via SSE.
   *
   * Same event types as sendMessage. Deletes messages from the given index
   * onwards and regenerates the AI response.
   *
   * @returns {{ abort: () => void }} Call abort() to cancel the request
   */
  editMessage(conversationId, index, content, callbacks) {
    const { onError, onAbort } = callbacks;
    const abortController = new AbortController();

    const execute = async () => {
      try {
        const res = await fetch(
          `${this.apiUrl}/conversations/${conversationId}/messages`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ index, content }),
            signal: abortController.signal
          }
        );

        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;

            const eventData = line.slice(6);

            try {
              const event = JSON.parse(eventData);
              this._dispatchEvent(event, callbacks);
            } catch (parseError) {
              console.error('Failed to parse SSE event:', parseError);
            }
          }
        }
      } catch (error) {
        if (error.name === 'AbortError') {
          onAbort?.();
        } else {
          onError?.(error);
        }
      }
    };

    execute();

    return {
      abort: () => abortController.abort()
    };
  }

  /**
   * Route SSE event to the appropriate callback.
   */
  _dispatchEvent(event, callbacks) {
    const { onText, onToolCall, onToolResult, onCodeResult, onCodeDelta, onUsage, onComplete, onError } = callbacks;

    switch (event.type) {
      case 'text':
        onText?.(event.content);
        break;

      case 'tool_call':
        onToolCall?.({ id: event.id, name: event.name, input: event.input });
        break;

      case 'tool_result':
        onToolResult?.({ id: event.id, name: event.name, result: event.result, error: event.error });
        break;

      case 'code_delta':
        onCodeDelta?.(event.content);
        break;

      case 'code_result':
        onCodeResult?.({ stdout: event.stdout, stderr: event.stderr, return_value: event.return_value });
        break;

      case 'usage':
        onUsage?.({ input_tokens: event.input_tokens, output_tokens: event.output_tokens, total_tokens: event.total_tokens });
        break;

      case 'done':
        onComplete?.();
        break;

      case 'error':
        onError?.(new Error(event.content));
        break;
    }
  }
}
