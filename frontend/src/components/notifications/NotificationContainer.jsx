import { NotificationToast } from './NotificationToast'

export function NotificationContainer({
  notifications,
  onDismiss,
  onNavigate
}) {
  if (notifications.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3">
      {notifications.map(notification => (
        <NotificationToast
          key={notification.id}
          notification={notification}
          onDismiss={onDismiss}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  )
}
