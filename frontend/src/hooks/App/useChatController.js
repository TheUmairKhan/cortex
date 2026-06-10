import { useCallback, useEffect, useMemo } from 'react'
import { ChatClient } from '../../api/chat'
import { useConversations } from './useConversations'
import { useMessageStream } from './useMessageStream'
import { useNotifications } from './useNotifications'

/**
 * Main chat controller that orchestrates conversation, message, and notification hooks.
 * Provides the same public interface as before for App.jsx compatibility.
 */
export function useChatController(apiUrl) {
  const chatClient = useMemo(() => new ChatClient(apiUrl), [apiUrl])

  const {
    pendingNotifications,
    addNotification,
    dismissNotification
  } = useNotifications()

  const {
    conversationId,
    conversations,
    sidebarLoading,
    switchToConversation,
    createConversation,
    deleteConversation,
    refreshConversations,
    initialize
  } = useConversations(chatClient)

  const {
    messages,
    setMessages,
    generatingConversationIds,
    currentExecution,
    isLoading,
    sendMessage,
    stopGeneration,
    editMessage
  } = useMessageStream(chatClient, conversationId, {
    onConversationsRefresh: refreshConversations,
    addNotification
  })

  // Initialize on mount
  useEffect(() => {
    let cancelled = false
    initialize().then(msgs => {
      if (!cancelled) {
        setMessages(msgs)
      }
    })
    return () => { cancelled = true }
  }, [initialize, setMessages])

  const handleSelectConversation = useCallback(async (id) => {
    if (id === conversationId) return
    try {
      const msgs = await switchToConversation(id)
      setMessages(msgs)
    } catch (error) {
      console.error('Failed to load conversation:', error)
    }
  }, [conversationId, switchToConversation, setMessages])

  const handleNewConversation = useCallback(async () => {
    try {
      await createConversation()
      setMessages([])
    } catch (error) {
      console.error('Failed to create conversation:', error)
    }
  }, [createConversation, setMessages])

  const handleDeleteConversation = useCallback(async (id) => {
    if (generatingConversationIds.has(id)) return

    try {
      const remaining = await deleteConversation(id)

      if (id === conversationId) {
        if (remaining.length > 0) {
          const msgs = await switchToConversation(remaining[0].id)
          setMessages(msgs)
        } else {
          await createConversation()
          setMessages([])
        }
      }
    } catch (error) {
      console.error('Failed to delete conversation:', error)
    }
  }, [conversationId, generatingConversationIds, deleteConversation, switchToConversation, createConversation, setMessages])

  const handleSubmit = useCallback((inputValue) => {
    if (!conversationId) return
    sendMessage(conversationId, inputValue)
  }, [conversationId, sendMessage])

  const handleStop = useCallback(() => {
    if (conversationId) {
      stopGeneration(conversationId)
    }
  }, [conversationId, stopGeneration])

  const handleEditMessage = useCallback((messageIndex, newContent) => {
    if (!conversationId) return
    editMessage(conversationId, messageIndex, newContent)
  }, [conversationId, editMessage])

  return {
    conversationId,
    conversations,
    messages,
    sidebarLoading,

    isLoading,
    generatingConversationIds,
    currentExecution,

    pendingNotifications,
    dismissNotification,

    handleSelectConversation,
    handleNewConversation,
    handleDeleteConversation,
    handleSubmit,
    handleStop,
    handleEditMessage
  }
}
