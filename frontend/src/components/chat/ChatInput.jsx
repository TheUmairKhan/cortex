import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CircleStop, Send } from 'lucide-react'
import { useGlobalInputFocus } from '@/hooks/ChatInput/useGlobalInputFocus'

const MAX_TEXTAREA_HEIGHT = 200

export function ChatInput({ onSubmit, onStop, isLoading, conversationId }) {
  const [input, setInput] = useState('')
  const inputRef = useRef(null)
  const formRef = useRef(null)
  const prevConversationIdRef = useRef(conversationId)
  const inputCacheRef = useRef({})

  // Cache input when conversation changes, restore cached input for new conversation
  if (conversationId !== prevConversationIdRef.current) {
    // Save current input for previous conversation
    if (prevConversationIdRef.current) {
      inputCacheRef.current[prevConversationIdRef.current] = input
    }
    prevConversationIdRef.current = conversationId
    setInput(inputCacheRef.current[conversationId] || '')
  }

  // Auto-focus on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Auto-resize textarea
  const resizeTextarea = () => {
    const textarea = inputRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    const nextHeight = Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT)
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden'
  }

  const handleInputChange = (e) => {
    setInput(e.target.value)
    resizeTextarea()
  }

  const handlePaste = (text) => {
    const textarea = inputRef.current
    if (!textarea) return
    const start = textarea.selectionStart ?? textarea.value.length
    const end = textarea.selectionEnd ?? textarea.value.length
    const nextValue = textarea.value.slice(0, start) + text + textarea.value.slice(end)
    setInput(nextValue)
    textarea.focus()
    const nextCaret = start + text.length
    requestAnimationFrame(() => {
      textarea.setSelectionRange(nextCaret, nextCaret)
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!input.trim()) return
    onSubmit(input)
    setInput('')
    // Clear cache for this conversation after submitting
    delete inputCacheRef.current[conversationId]
  }

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter') return
    if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    formRef.current?.requestSubmit()
  }

  useGlobalInputFocus(inputRef, { disabled: isLoading, onPaste: handlePaste })

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="p-4 border-t border-border/40">
      <div className="flex gap-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder="Ask about operations, incidents, or team performance..."
          className="flex h-9 w-full resize-none rounded-md border border-input bg-secondary/50 px-3 py-2 text-base shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm border-border/40"
          disabled={isLoading}
          rows={1}
        />
        {isLoading ? (
          <Button type="button" size="icon" onClick={onStop}>
            <CircleStop className="size-5" />
          </Button>
        ) : (
          <Button type="submit" size="icon">
            <Send className="size-4" />
          </Button>
        )}
      </div>
    </form>
  )
}
