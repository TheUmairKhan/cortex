import ReactMarkdown from 'react-markdown'

export function MarkdownContent({ content }) {
  if (!content) return null

  return (
    <div className="text-sm text-zinc-300 space-y-2">
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="leading-relaxed">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold text-zinc-100">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          h1: ({ children }) => <h1 className="text-lg font-bold text-zinc-100 mt-3 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-base font-semibold text-zinc-100 mt-3 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-sm font-semibold text-zinc-200 mt-2 mb-1">{children}</h3>,
          ul: ({ children }) => <ul className="list-disc list-inside space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal list-inside space-y-1">{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          code: ({ children }) => (
            <code className="px-1.5 py-0.5 bg-zinc-800 rounded text-emerald-400 font-mono text-xs">
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="p-3 bg-zinc-900/50 border border-zinc-700 rounded-lg overflow-x-auto text-xs">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-zinc-600 pl-3 text-zinc-400 italic">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-violet-400 hover:underline">
              {children}
            </a>
          ),
          hr: () => <hr className="border-zinc-700" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
