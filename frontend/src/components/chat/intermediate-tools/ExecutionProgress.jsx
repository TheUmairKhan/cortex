import { Bot } from 'lucide-react'
import { CollapsibleExecutionBlock } from './CollapsibleExecutionBlock'
import { MarkdownContent } from '../MarkdownContent'

export function ExecutionProgress({ execution }) {
  if (!execution) return null

  const streamingText = execution.textParts?.join('') || ''

  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
        <Bot className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 space-y-3 min-w-0">
        {/* Collapsible execution block - shows from the start with timer */}
        <CollapsibleExecutionBlock
          execution={execution}
          isRunning={true}
        />

        {/* Streaming text display */}
        {streamingText && (
          <div className="bg-secondary rounded-lg px-4 py-3">
            <MarkdownContent content={streamingText} />
          </div>
        )}
      </div>
    </div>
  )
}
