/**
 * Pure helper functions for message transformation.
 * No React dependencies - these are stateless utilities.
 */

/**
 * Maps API messages to include execution data in the expected UI format.
 * Matches code_execution tool calls with their results.
 */
export function mapMessagesWithExecution(messages) {
  return messages.map(msg => {
    if (!msg.execution) {
      return { role: msg.role, content: msg.content }
    }

    const codeResults = msg.execution.codeResults || []
    let resultIndex = 0

    const toolCalls = (msg.execution.toolCalls || []).map(tc => {
      if (tc.name !== 'code_execution') return tc

      const result = codeResults[resultIndex]
      if (result) {
        resultIndex++
        return {
          ...tc,
          status: tc.status === 'running' ? 'completed' : tc.status,
          result: tc.result ?? result.return_value
        }
      }
      return tc
    })

    return {
      role: msg.role,
      content: msg.content,
      execution: {
        textParts: [],
        toolCalls,
        codeResults,
        startTime: msg.execution.startTime,
        endTime: msg.execution.endTime,
        tokens: msg.execution.tokens
      }
    }
  })
}

/**
 * Creates an empty execution state object for a new generation.
 */
export function createInitialExecution() {
  return {
    textParts: [],
    toolCalls: [],
    codeResults: [],
    streamingCode: '',
    startTime: Date.now(),
    endTime: null,
    tokens: null
  }
}

/**
 * Builds an assistant message with execution data.
 */
export function buildAssistantMessage(execution, content) {
  return {
    role: 'assistant',
    content,
    execution: { ...execution, endTime: Date.now() }
  }
}
