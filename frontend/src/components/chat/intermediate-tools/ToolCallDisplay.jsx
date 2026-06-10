import { CheckCircle2, Code2, Terminal, Loader2 } from 'lucide-react'
import { ToolResultFormatter } from './ToolResultFormatter'
import { CodeBlock } from './CodeBlock'

// Tools that have custom formatters
const FORMATTED_TOOLS = [
  'get_team_members',
  'get_projects',
  'get_incidents',
  'get_budgets',
  'get_customer_feedback',
  'get_deployments',
]

export function ToolCallDisplay({ call }) {
  const isRunning = call.status === 'running'
  const hasError = call.error
  const isCodeExecution = call.name === 'code_execution'
  const hasFormatter = FORMATTED_TOOLS.includes(call.name)

  return (
    <div className="bg-zinc-900/50 rounded-lg border border-zinc-700">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-800/50">
        <div className={`w-2 h-2 rounded-full ${
          isRunning ? 'bg-amber-500 animate-pulse' :
          hasError ? 'bg-red-500' : 'bg-emerald-500'
        }`} />
        {isCodeExecution ? (
          <Code2 className="w-3 h-3 text-zinc-400" />
        ) : (
          <Terminal className="w-3 h-3 text-zinc-400" />
        )}
        <span className="text-sm font-mono text-zinc-200">{call.name}</span>
        {isRunning && <Loader2 className="w-3 h-3 animate-spin text-zinc-400 ml-auto" />}
        {!isRunning && !hasError && <CheckCircle2 className="w-3 h-3 text-emerald-500 ml-auto" />}
      </div>

      {/* Input parameters - special handling for code_execution */}
      <div className="px-3 py-2 border-b border-zinc-700/50 grid">
        <p className="text-xs text-zinc-500 mb-1">
          {isCodeExecution ? 'Code' : 'Parameters'}
        </p>
        <div className="max-h-64 overflow-auto min-w-0">
          {isCodeExecution && call.input?.code ? (
            <CodeBlock code={call.input.code} language="python" />
          ) : (
            <pre className="text-xs font-mono text-zinc-300 w-max">
              {JSON.stringify(call.input, null, 2)}
            </pre>
          )}
        </div>
      </div>

      {/* Result */}
      {call.result !== null && (
        <div className="py-2 grid">
          <p className="text-xs text-zinc-500 mb-1 px-3">Result</p>
          {hasFormatter && !hasError ? (
            <div className="max-h-48 overflow-auto px-3 min-w-0">
              <ToolResultFormatter toolName={call.name} result={call.result} />
            </div>
          ) : (
            <pre className={`text-xs font-mono overflow-x-auto max-h-32 overflow-y-auto px-3 ${
              hasError ? 'text-red-400' : 'text-emerald-400'
            }`}>
              {typeof call.result === 'string'
                ? call.result
                : JSON.stringify(call.result, null, 2)
              }
            </pre>
          )}
        </div>
      )}
    </div>
  )
}
