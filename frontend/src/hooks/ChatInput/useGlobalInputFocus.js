import { useEffect } from 'react'

/**
 * Focuses the input when user types or pastes anywhere on the page.
 * Respects existing input/textarea focus and modifier keys.
 */
export function useGlobalInputFocus(inputRef, { disabled = false, onPaste } = {}) {
  // Focus input when typing anywhere
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (disabled) return
      if (event.defaultPrevented) return

      const target = event.target
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key.length !== 1 && event.key !== 'Backspace') return

      inputRef.current?.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled]) // inputRef is a stable ref, not needed in deps

  // Handle paste anywhere
  useEffect(() => {
    if (!onPaste) return

    const handlePaste = (event) => {
      if (disabled) return
      if (event.defaultPrevented) return

      const target = event.target
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return
      }

      const text = event.clipboardData?.getData('text')
      if (!text) return

      event.preventDefault()
      onPaste(text)
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [disabled, onPaste]) // inputRef is stable, no need in deps
}
