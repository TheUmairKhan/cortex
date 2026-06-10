import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'

// Custom theme based on oneDark but with transparent background
const customTheme = {
  ...oneDark,
  'pre[class*="language-"]': {
    ...oneDark['pre[class*="language-"]'],
    background: 'transparent',
    margin: 0,
    padding: 0,
    overflow: 'visible',
  },
  'code[class*="language-"]': {
    ...oneDark['code[class*="language-"]'],
    background: 'transparent',
  },
}

export function CodeBlock({ code, language = 'python' }) {
  if (!code) return null

  return (
    <SyntaxHighlighter
      language={language}
      style={customTheme}
      customStyle={{
        background: 'transparent',
        margin: 0,
        padding: 0,
        fontSize: '0.75rem',
        lineHeight: '1.5',
      }}
      codeTagProps={{
        style: {
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        }
      }}
    >
      {code}
    </SyntaxHighlighter>
  )
}
