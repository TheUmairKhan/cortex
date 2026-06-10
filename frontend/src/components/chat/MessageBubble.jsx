import { useState } from 'react'
import { Bot, Pencil, User } from 'lucide-react'
import { CollapsibleExecutionBlock } from './intermediate-tools/CollapsibleExecutionBlock'
import { EditableMessage } from './EditableMessage'
import { MarkdownContent } from './MarkdownContent'

export function MessageBubble({ message, index, onEdit, isEditDisabled }) {
  const isUser = message.role === 'user'
  const [isEditing, setIsEditing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  if (isUser) {
    const handleSave = (newContent) => {
      setIsEditing(false)
      onEdit?.(index, newContent)
    }

    const handleCancel = () => {
      setIsEditing(false)
    }

    if (isEditing) {
      return (
        <div className="flex gap-3 justify-end">
          <EditableMessage
            initialContent={message.content}
            onSave={handleSave}
            onCancel={handleCancel}
          />
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4" />
          </div>
        </div>
      )
    }

    return (
      <div
        className="flex gap-3 justify-end group"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {isHovered && !isEditDisabled && onEdit && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="self-center p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
            aria-label="Edit message"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
        <div className="rounded-lg px-4 py-3 max-w-[80%] bg-violet-600 text-white">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
          <User className="w-4 h-4" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 space-y-3 min-w-0">
        {message.execution && (message.execution.toolCalls?.length > 0 || message.execution.codeResults?.length > 0) && (
          <CollapsibleExecutionBlock
            execution={message.execution}
            isRunning={false}
          />
        )}
        {message.content && (
          <div className="bg-secondary rounded-lg px-4 py-3">
            <MarkdownContent content={message.content} />
          </div>
        )}
      </div>
    </div>
  )
}
