import { useCallback, useState } from 'react'

/**
 * Manages pending notifications for background completion events.
 */
export function useNotifications() {
  const [pendingNotifications, setPendingNotifications] = useState([])

  const addNotification = useCallback((notification) => {
    setPendingNotifications(prev => [...prev, notification])
  }, [])

  const dismissNotification = useCallback((id) => {
    setPendingNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  return {
    pendingNotifications,
    addNotification,
    dismissNotification
  }
}
