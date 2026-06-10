import { useEffect, useRef, useState } from 'react'

/**
 * Manages auto-scroll behavior for a scrollable container.
 * - Tracks if user is at bottom
 * - Auto-scrolls to bottom when new content arrives (if already at bottom)
 * - Shows/hides scroll-to-bottom button
 */
export function useAutoScroll(deps = []) {
  const scrollAreaRef = useRef(null)
  const messagesEndRef = useRef(null)
  const isAtBottomRef = useRef(true)
  const prevDepsLengthRef = useRef(deps[0] ?? 0)
  const [showScrollButton, setShowScrollButton] = useState(false)

  const getViewport = () => {
    return scrollAreaRef.current?.querySelector('[data-radix-scroll-area-viewport]')
  }

  const updateScrollState = () => {
    const viewport = getViewport()
    if (!viewport) return
    const { scrollTop, scrollHeight, clientHeight } = viewport
    const threshold = 32
    const atBottom = scrollHeight - (scrollTop + clientHeight) <= threshold
    isAtBottomRef.current = atBottom
    setShowScrollButton(!atBottom)
  }

  const scrollToBottom = (behavior = 'auto') => {
    messagesEndRef.current?.scrollIntoView({ behavior })
  }

  // Auto-scroll when deps change (e.g., messages.length)
  useEffect(() => {
    const currentLength = deps[0] ?? 0
    if (currentLength > prevDepsLengthRef.current && isAtBottomRef.current) {
      scrollToBottom('smooth')
    }
    prevDepsLengthRef.current = currentLength
  })

  // Set up scroll listener
  useEffect(() => {
    const viewport = getViewport()
    if (!viewport) return
    // eslint-disable-next-line react-hooks/set-state-in-effect
    updateScrollState()
    const handleScroll = () => updateScrollState()
    viewport.addEventListener('scroll', handleScroll, { passive: true })
    return () => viewport.removeEventListener('scroll', handleScroll)
  })

  // Update scroll state after render
  useEffect(() => {
    const id = requestAnimationFrame(() => updateScrollState())
    return () => cancelAnimationFrame(id)
  })

  return {
    scrollAreaRef,
    messagesEndRef,
    showScrollButton,
    scrollToBottom,
  }
}
