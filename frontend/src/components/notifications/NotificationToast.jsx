import { useCallback } from 'react'
import { Card } from '@/components/ui/card'
import { Bot, X } from 'lucide-react'

export function NotificationToast({
  notification,
  onDismiss,
  onNavigate,
  autoDismissMs = 5000
}) {
  const handleAnimationEnd = useCallback(() => {
    onDismiss(notification.id)
  }, [notification.id, onDismiss])

  const handleClick = useCallback(() => {
    onNavigate(notification.conversationId)
    onDismiss(notification.id)
  }, [notification.conversationId, notification.id, onNavigate, onDismiss])

  const handleClose = useCallback((e) => {
    e.stopPropagation()
    onDismiss(notification.id)
  }, [notification.id, onDismiss])

  return (
    <Card
      onClick={handleClick}
      onAnimationEnd={handleAnimationEnd}
      className="w-80 p-4 cursor-pointer bg-card/95 backdrop-blur-sm border-border/40 shadow-lg hover:bg-card hover:shadow-xl animate-toast-lifecycle"
      style={{ '--toast-duration': `${autoDismissMs}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-sm text-foreground truncate">
              {notification.title}
            </p>
            <button
              onClick={handleClose}
              className="flex-shrink-0 p-1 rounded hover:bg-secondary/50 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
            {notification.snippet}
          </p>
        </div>
      </div>
    </Card>
  )
}
