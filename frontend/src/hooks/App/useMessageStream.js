import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createInitialExecution,
  buildAssistantMessage,
  mapMessagesWithExecution
} from './messageTransformers'

/**
 * Creates all stream event handlers for a chat message.
 * Encapsulates callback logic to keep the main hook clean.
 */
function createStreamHandlers({
  conversationId,
  executionsRef,
  setExecutionsByConversation,
  viewedConversationIdRef,
  setMessages,
  onComplete,
  onConversationsRefresh,
  addNotification,
  cleanup
}) {
  const updateExecution = (updater) => {
    const current = executionsRef.current[conversationId]
    const updated = updater(current)
    executionsRef.current[conversationId] = updated
    setExecutionsByConversation(prev => ({ ...prev, [conversationId]: updated }))
  }

  const isViewingThis = () => viewedConversationIdRef.current === conversationId

  const addMessageIfViewing = (message) => {
    if (isViewingThis()) {
      setMessages(prev => [...prev, message])
    }
  }

  return {
    onText: (content) => {
      updateExecution(exec => ({
        ...exec,
        textParts: [...exec.textParts, content]
      }))
    },

    onToolCall: (call) => {
      updateExecution(exec => ({
        ...exec,
        toolCalls: [...exec.toolCalls, { ...call, status: 'running', result: null }]
      }))
    },

    onToolResult: (result) => {
      updateExecution(exec => ({
        ...exec,
        toolCalls: exec.toolCalls.map(tc =>
          tc.id === result.id
            ? { ...tc, status: 'completed', result: result.result, error: result.error }
            : tc
        )
      }))
    },

    onCodeDelta: (content) => {
      updateExecution(exec => ({
        ...exec,
        streamingCode: exec.streamingCode + content
      }))
    },

    onCodeResult: (result) => {
      updateExecution(exec => {
        const toolCalls = exec.toolCalls.map((tc, idx, arr) => {
          if (tc.name !== 'code_execution' || tc.status !== 'running') return tc

          const hasLaterRunning = arr.slice(idx + 1).some(
            t => t.name === 'code_execution' && t.status === 'running'
          )
          return hasLaterRunning ? tc : { ...tc, status: 'completed', result: result.return_value }
        })

        return {
          ...exec,
          toolCalls,
          codeResults: [...exec.codeResults, result],
          streamingCode: ''
        }
      })
    },

    onUsage: (usage) => {
      updateExecution(exec => ({ ...exec, tokens: usage }))
    },

    onComplete: async () => {
      const exec = executionsRef.current[conversationId]
      const finalText = exec.textParts.join('')
      const message = buildAssistantMessage(exec, finalText)

      const convs = await onConversationsRefresh()

      if (isViewingThis()) {
        setMessages(prev => [...prev, message])
      } else {
        const conv = convs.find(c => c.id === conversationId)
        addNotification({
          id: Date.now().toString(),
          conversationId,
          title: conv?.title || 'Conversation',
          snippet: finalText.slice(0, 100) + (finalText.length > 100 ? '...' : ''),
          timestamp: Date.now()
        })
      }

      onComplete?.()
      cleanup()
    },

    onError: (error) => {
      console.error('Stream error:', error)
      addMessageIfViewing({
        role: 'assistant',
        content: `Error: ${error.message}. Please try again.`
      })
      cleanup()
    },

    onAbort: () => {
      const exec = executionsRef.current[conversationId]
      const hasContent = exec?.textParts.length > 0 ||
                         exec?.toolCalls.length > 0 ||
                         exec?.codeResults.length > 0

      addMessageIfViewing({
        role: 'assistant',
        content: hasContent ? exec.textParts.join('') : '[Generation stopped]',
        execution: hasContent ? { ...exec, endTime: Date.now() } : null
      })
      cleanup()
    }
  }
}

/**
 * Manages messages and streaming for the active conversation.
 * Supports concurrent generations across multiple conversations.
 */
export function useMessageStream(chatClient, conversationId, callbacks = {}) {
  const { onConversationsRefresh, addNotification } = callbacks

  const [messages, setMessages] = useState([])
  const [generatingConversationIds, setGeneratingConversationIds] = useState(new Set())
  const [executionsByConversation, setExecutionsByConversation] = useState({})

  const executionsRef = useRef({})
  const abortsRef = useRef({})
  const viewedConversationIdRef = useRef(null)

  useEffect(() => {
    viewedConversationIdRef.current = conversationId
  }, [conversationId])

  const isLoading = generatingConversationIds.has(conversationId)
  const currentExecution = executionsByConversation[conversationId] || null

  /**
   * Load messages for a conversation.
   */
  const loadMessages = useCallback(async (id) => {
    const conv = await chatClient.getConversation(id)
    const mapped = mapMessagesWithExecution(conv.messages)
    setMessages(mapped)
    return mapped
  }, [chatClient])

  /**
   * Send a message and start streaming the response.
   */
  const sendMessage = useCallback((targetConversationId, inputValue, options = {}) => {
    if (!inputValue.trim() || !targetConversationId) return
    if (generatingConversationIds.has(targetConversationId)) return

    const { onComplete } = options

    setMessages(prev => [...prev, { role: 'user', content: inputValue }])
    setGeneratingConversationIds(prev => new Set([...prev, targetConversationId]))

    const initialExecution = createInitialExecution()
    executionsRef.current[targetConversationId] = initialExecution
    setExecutionsByConversation(prev => ({ ...prev, [targetConversationId]: initialExecution }))

    const cleanup = () => {
      delete executionsRef.current[targetConversationId]
      delete abortsRef.current[targetConversationId]
      setExecutionsByConversation(prev => {
        const next = { ...prev }
        delete next[targetConversationId]
        return next
      })
      setGeneratingConversationIds(prev => {
        const next = new Set(prev)
        next.delete(targetConversationId)
        return next
      })
    }

    const handlers = createStreamHandlers({
      conversationId: targetConversationId,
      executionsRef,
      setExecutionsByConversation,
      viewedConversationIdRef,
      setMessages,
      onComplete,
      onConversationsRefresh,
      addNotification,
      cleanup
    })

    const { abort } = chatClient.sendMessage(targetConversationId, inputValue, handlers)
    abortsRef.current[targetConversationId] = abort
  }, [chatClient, generatingConversationIds, onConversationsRefresh, addNotification])

  /**
   * Stop the current generation for a conversation.
   */
  const stopGeneration = useCallback((targetConversationId) => {
    abortsRef.current[targetConversationId]?.()
  }, [])

  /**
   * Edit a message and regenerate the response.
   * Truncates messages from the given index and streams a new AI response.
   */
  const editMessage = useCallback((targetConversationId, messageIndex, newContent, options = {}) => {
    if (!newContent.trim() || !targetConversationId) return
    if (generatingConversationIds.has(targetConversationId)) return

    const { onComplete } = options

    // Truncate messages: keep only messages before the edited index
    setMessages(prev => [
      ...prev.slice(0, messageIndex),
      { role: 'user', content: newContent }
    ])

    setGeneratingConversationIds(prev => new Set([...prev, targetConversationId]))

    const initialExecution = createInitialExecution()
    executionsRef.current[targetConversationId] = initialExecution
    setExecutionsByConversation(prev => ({ ...prev, [targetConversationId]: initialExecution }))

    const cleanup = () => {
      delete executionsRef.current[targetConversationId]
      delete abortsRef.current[targetConversationId]
      setExecutionsByConversation(prev => {
        const next = { ...prev }
        delete next[targetConversationId]
        return next
      })
      setGeneratingConversationIds(prev => {
        const next = new Set(prev)
        next.delete(targetConversationId)
        return next
      })
    }

    const handlers = createStreamHandlers({
      conversationId: targetConversationId,
      executionsRef,
      setExecutionsByConversation,
      viewedConversationIdRef,
      setMessages,
      onComplete,
      onConversationsRefresh,
      addNotification,
      cleanup
    })

    const { abort } = chatClient.editMessage(targetConversationId, messageIndex, newContent, handlers)
    abortsRef.current[targetConversationId] = abort
  }, [chatClient, generatingConversationIds, onConversationsRefresh, addNotification])

  return {
    messages,
    setMessages,
    loadMessages,
    generatingConversationIds,
    currentExecution,
    isLoading,
    sendMessage,
    stopGeneration,
    editMessage
  }
}
