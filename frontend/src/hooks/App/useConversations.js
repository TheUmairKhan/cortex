import { useCallback, useState } from 'react'
import { mapMessagesWithExecution } from './messageTransformers'

const STORAGE_KEY = 'activeConversationId'

/**
 * Manages conversation list and selection.
 * Handles CRUD operations and localStorage persistence.
 */
export function useConversations(chatClient) {
  const [conversationId, setConversationId] = useState(null)
  const [conversations, setConversations] = useState([])
  const [sidebarLoading, setSidebarLoading] = useState(true)


   // Switch to a conversation and load its messages.
   // Optionally accepts messagesOverride to skip fetching.
  const switchToConversation = useCallback(async (id, messagesOverride = null) => {
    setConversationId(id)
    localStorage.setItem(STORAGE_KEY, id)

    if (messagesOverride !== null) {
      return messagesOverride
    }

    const conv = await chatClient.getConversation(id)
    return mapMessagesWithExecution(conv.messages)
  }, [chatClient])

  // Create a new conversation and switch to it.
  const createConversation = useCallback(async () => {
    const newConv = await chatClient.createConversation()
    setConversations(prev => [newConv, ...prev])
    await switchToConversation(newConv.id, [])
    return newConv
  }, [chatClient, switchToConversation])

  // Delete a conversation.
  const deleteConversation = useCallback(async (id) => {
    await chatClient.deleteConversation(id)
    const remaining = conversations.filter(c => c.id !== id)
    setConversations(remaining)
    return remaining
  }, [chatClient, conversations])

  // Refresh the conversation list from the server.
  const refreshConversations = useCallback(async () => {
    const convs = await chatClient.getConversations()
    setConversations(convs)
    return convs
  }, [chatClient])

  // Initialize conversations and return the messages for the active conversation.
  // Called by useChatController on mount.
  const initialize = useCallback(async () => {
    try {
      setSidebarLoading(true)
      const convs = await chatClient.getConversations()
      setConversations(convs)

      const savedId = localStorage.getItem(STORAGE_KEY)
      const savedConv = savedId && convs.find(c => c.id === savedId)

      if (savedConv) {
        return await switchToConversation(savedConv.id)
      } else if (convs.length > 0) {
        return await switchToConversation(convs[0].id)
      } else {
        const newConv = await chatClient.createConversation()
        setConversations([newConv])
        return await switchToConversation(newConv.id, [])
      }
    } catch (error) {
      console.error('Failed to initialize conversations:', error)
      return []
    } finally {
      setSidebarLoading(false)
    }
  }, [chatClient, switchToConversation])

  return {
    conversationId,
    conversations,
    sidebarLoading,
    setConversations,
    switchToConversation,
    createConversation,
    deleteConversation,
    refreshConversations,
    initialize
  }
}
