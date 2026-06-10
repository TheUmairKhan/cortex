import { useState, useEffect, useRef } from 'react'
import { Loader2, Cpu, ChevronDown, Code } from 'lucide-react'
import { ToolCallDisplay } from './ToolCallDisplay'
import { CodeResultDisplay } from './CodeResultDisplay'

// Extract code from the streaming partial JSON
function extractCodeFromPartialJson(partialJson) {
  if (!partialJson) return ''
  // The partial JSON builds up like: {"code":"print('hello')...
  const codeMatch = partialJson.match(/"code"\s*:\s*"((?:[^"\\]|\\.)*)/)
  if (codeMatch) {
    // Unescape the JSON string
    try {
      return JSON.parse(`"${codeMatch[1]}"`)
    } catch {
      return codeMatch[1].replace(/\\n/g, '\n').replace(/\\"/g, '"')
    }
  }
  return ''
}

export function CollapsibleExecutionBlock({ execution, isRunning }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [elapsedTime, setElapsedTime] = useState(0)
  const hasCodeExecutionTool = execution.toolCalls?.some(tc => tc.name === 'code_execution')
  const showStreamingCode = isRunning && execution.streamingCode && !hasCodeExecutionTool
  const hasAutoExpandedRef = useRef(false)

  // Auto-expand when streaming code starts (only once per execution)
  if (showStreamingCode && !hasAutoExpandedRef.current) {
    hasAutoExpandedRef.current = true
    setIsExpanded(true)
  }
  // Reset the flag when streaming stops
  if (!showStreamingCode && hasAutoExpandedRef.current) {
    hasAutoExpandedRef.current = false
  }

  // Update elapsed time while running
  useEffect(() => {
    if (!execution?.startTime) return

    if (isRunning) {
      const interval = setInterval(() => {
        setElapsedTime(Math.floor((Date.now() - execution.startTime) / 1000))
      }, 1000)
      return () => clearInterval(interval)
    } else if (execution.endTime) {
      setElapsedTime(Math.floor((execution.endTime - execution.startTime) / 1000))
    }
  }, [execution?.startTime, execution?.endTime, isRunning])

  // Generate summary text
  const getSummary = () => {
    const toolCount = execution.toolCalls?.length || 0
    const codeCount = execution.codeResults?.length || 0

    if (isRunning) {
      // Check if code is being generated
      const runningTool = execution.toolCalls?.find(tc => tc.status === 'running')
      if (runningTool) {
        if (runningTool.name === 'code_execution') {
          return 'Executing code...'
        }
        return `Executing ${runningTool.name}...`
      }
      if (showStreamingCode) {
        return 'Generating code...'
      }
      if (toolCount === 0 && codeCount === 0) {
        return 'Processing...'
      }
      return 'Processing tool calls...'
    }

    if (toolCount === 0 && codeCount === 0) {
      return 'Completed'
    }

    const parts = []
    if (toolCount > 0) {
      parts.push(`${toolCount} tool call${toolCount > 1 ? 's' : ''}`)
    }
    if (codeCount > 0) {
      parts.push(`${codeCount} code execution${codeCount > 1 ? 's' : ''}`)
    }
    return `Executed ${parts.join(' and ')}`
  }

  return (
    <div className="bg-zinc-900/50 rounded-lg border border-zinc-700 overflow-hidden">
      {/* Collapsible header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-zinc-800/30 transition-colors"
      >
        {isRunning ? (
          <Loader2 className="w-4 h-4 text-amber-500 animate-spin" />
        ) : (
          <Cpu className="w-4 h-4 text-zinc-400" />
        )}
        <span className="flex-1 text-left text-sm text-zinc-300">
          {getSummary()}
        </span>
        <div className="flex items-center gap-2 text-xs text-zinc-500 tabular-nums">
          {execution.tokens && (
            <>
              <span>{execution.tokens.output_tokens.toLocaleString()} tokens</span>
              <span className="text-zinc-600">·</span>
            </>
          )}
          <span>{elapsedTime}s</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-zinc-500 transition-transform duration-200 ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <div className="border-t border-zinc-700/50 p-3 space-y-3">
          {/* Tool calls */}
          {execution.toolCalls?.map((call, i) => (
            <ToolCallDisplay key={call.id || i} call={call} />
          ))}

          {/* Streaming code display */}
          {showStreamingCode && (
            <div className="bg-zinc-800/50 rounded-md border border-zinc-700/50 overflow-hidden">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-zinc-800/80 border-b border-zinc-700/50">
                <Code className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-xs text-zinc-400">Generating code...</span>
              </div>
              <pre className="p-3 text-xs text-zinc-300 overflow-x-auto font-mono">
                <code>{extractCodeFromPartialJson(execution.streamingCode)}</code>
              </pre>
            </div>
          )}

          {/* Code results */}
          {execution.codeResults?.map((result, i) => (
            <CodeResultDisplay key={i} result={result} />
          ))}
        </div>
      )}
    </div>
  )
}
