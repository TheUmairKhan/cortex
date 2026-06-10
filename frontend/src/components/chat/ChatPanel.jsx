import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ArrowDown, Bot, MessageSquare, Sparkles } from 'lucide-react'
import { ChatInput } from './ChatInput'
import { ExecutionProgress } from './intermediate-tools/ExecutionProgress'
import { MessageBubble } from './MessageBubble'
import { useAutoScroll } from '@/hooks/ChatPanel/useAutoScroll'

// Static components - no props, defined outside to avoid recreation
const EmptyState = (
  <div className="text-center py-12 text-muted-foreground">
    <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
    <p className="text-sm">Start a conversation with your Operations AI</p>
    <p className="text-xs mt-2 max-w-md mx-auto">
      Try: "Which projects have declining customer satisfaction and open P1+ incidents?"
    </p>
  </div>
)

const ChatHeader = (
  <CardHeader className="pb-3 border-b border-border/40">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Bot className="w-5 h-5 text-violet-500" />
        <CardTitle className="text-lg">Operations AI</CardTitle>
      </div>
      <Badge variant="secondary" className="gap-1">
        <Sparkles className="w-3 h-3" />
        Programmatic Tool Calling
      </Badge>
    </div>
    <CardDescription>
      Ask questions about team performance, incidents, and operations
    </CardDescription>
  </CardHeader>
)

export function ChatPanel({
  messages,
  currentExecution,
  isLoading,
  onSubmit,
  onStop,
  onEditMessage,
  conversationId
}) {
  const {
    scrollAreaRef,
    messagesEndRef,
    showScrollButton,
    scrollToBottom,
  } = useAutoScroll([messages.length])

  return (
    <Card className="h-[600px] flex flex-col bg-card/50 backdrop-blur-sm border-border/40">
      {ChatHeader}

      <CardContent className="relative flex-1 flex flex-col p-0 overflow-hidden">
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              EmptyState
            ) : (
              messages.map((msg, i) => (
                <MessageBubble
                  key={i}
                  message={msg}
                  index={i}
                  onEdit={onEditMessage}
                  isEditDisabled={isLoading}
                />
              ))
            )}

            {currentExecution && <ExecutionProgress execution={currentExecution} />}

            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        {showScrollButton && messages.length > 0 && (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            className="absolute left-1/2 -translate-x-1/2 bottom-20 h-10 w-10 rounded-full shadow-md"
            onClick={() => scrollToBottom()}
            aria-label="Scroll to latest message"
          >
            <ArrowDown className="w-4 h-4" />
          </Button>
        )}

        <ChatInput
          onSubmit={onSubmit}
          onStop={onStop}
          isLoading={isLoading}
          conversationId={conversationId}
        />
      </CardContent>
    </Card>
  )
}
