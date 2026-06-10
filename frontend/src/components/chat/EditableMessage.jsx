import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Check, X } from 'lucide-react'

/**
 * Inline editing component for user messages.
 * Features:
 * - Auto-resizing textarea (max 200px height)
 * - Save button (disabled if empty)
 * - Cancel button
 * - Keyboard shortcuts: Enter to save, Escape to cancel
 * - Auto-focus and select all on mount
 */
export function EditableMessage({ initialContent, onSave, onCancel }) {
  const [content, setContent] = useState(initialContent)
  const textareaRef = useRef(null)

  // Auto-focus and select all on mount
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.select()
    }
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [content])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  const handleSave = () => {
    const trimmed = content.trim()
    if (trimmed && trimmed !== initialContent) {
      onSave(trimmed)
    } else if (trimmed === initialContent) {
      // Content unchanged, just cancel
      onCancel()
    }
  }

  const isEmpty = !content.trim()

  return (
    <div className="flex flex-col gap-2 w-full max-w-[80%] ml-auto">
      <textarea
        ref={textareaRef}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onKeyDown={handleKeyDown}
        className="w-full px-4 py-3 rounded-lg bg-violet-600 text-white text-sm resize-none focus:outline-none focus:ring-2 focus:ring-violet-400"
        style={{ minHeight: '44px', maxHeight: '200px' }}
      />
      <div className="flex gap-2 justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onCancel}
          className="h-8 px-3 text-muted-foreground hover:text-foreground"
        >
          <X className="w-4 h-4 mr-1" />
          Cancel
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleSave}
          disabled={isEmpty}
          className="h-8 px-3"
        >
          <Check className="w-4 h-4 mr-1" />
          Save
        </Button>
      </div>
    </div>
  )
}
