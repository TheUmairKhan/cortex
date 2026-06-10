import { Code2 } from 'lucide-react'

export function CodeResultDisplay({ result }) {
  const hasOutput = result.stdout || result.stderr || result.return_value

  if (!hasOutput) return null

  return (
    <div className="bg-zinc-900/50 rounded-lg border border-zinc-700 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-800/50">
        <Code2 className="w-3 h-3 text-zinc-400" />
        <span className="text-xs text-zinc-400">Code Execution Result</span>
      </div>

      {result.stdout && (
        <div className="px-3 py-2 border-b border-zinc-700/50">
          <p className="text-xs text-zinc-500 mb-1">stdout</p>
          <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap overflow-x-auto">
            {result.stdout}
          </pre>
        </div>
      )}

      {result.stderr && (
        <div className="px-3 py-2 border-b border-zinc-700/50">
          <p className="text-xs text-zinc-500 mb-1">stderr</p>
          <pre className="text-xs font-mono text-red-400 whitespace-pre-wrap overflow-x-auto">
            {result.stderr}
          </pre>
        </div>
      )}

      {result.return_value !== null && result.return_value !== undefined && (
        <div className="px-3 py-2">
          <p className="text-xs text-zinc-500 mb-1">Return Value</p>
          <pre className="text-xs font-mono text-emerald-400 overflow-x-auto">
            {JSON.stringify(result.return_value, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}
