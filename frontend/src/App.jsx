import { AppHeader } from './components/app/AppHeader'
import { ChatPanel } from './components/chat/ChatPanel'
import { ConversationSidebarArea } from './components/conversations/ConversationSidebarArea'
import { ExampleQueries } from './components/examples/ExampleQueries'
import { NotificationContainer } from './components/notifications/NotificationContainer'
import { StatsGrid } from './components/stats/StatsGrid'
import { ToolExecutionPanel } from './components/tools/ToolExecutionPanel'
import { useChatController } from './hooks/App/useChatController'

const apiUrl = import.meta.env.VITE_API_URL

function App() {
  const {
    messages,
    isLoading,
    generatingConversationIds,
    currentExecution,
    conversationId,
    conversations,
    sidebarLoading,
    pendingNotifications,
    dismissNotification,
    handleSelectConversation,
    handleNewConversation,
    handleDeleteConversation,
    handleSubmit,
    handleStop,
    handleEditMessage,
  } = useChatController(apiUrl)

  return (
    <div className="dark h-screen bg-background flex flex-col overflow-hidden">
      <AppHeader />

      <NotificationContainer
        notifications={pendingNotifications}
        onDismiss={dismissNotification}
        onNavigate={handleSelectConversation}
      />

      <div className="flex-1 flex overflow-hidden">
        <ConversationSidebarArea
          conversations={conversations}
          activeConversationId={conversationId}
          onSelectConversation={handleSelectConversation}
          onNewConversation={handleNewConversation}
          onDeleteConversation={handleDeleteConversation}
          generatingConversationIds={generatingConversationIds}
          sidebarLoading={sidebarLoading}
        />

        <main className="flex-1 overflow-y-auto p-6">
          <StatsGrid />

          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <ChatPanel
                messages={messages}
                currentExecution={currentExecution}
                isLoading={isLoading}
                onSubmit={handleSubmit}
                onStop={handleStop}
                onEditMessage={handleEditMessage}
                conversationId={conversationId}
              />
            </div>

            <div className="space-y-6">
              <ToolExecutionPanel />
              <ExampleQueries onSelectQuery={handleSubmit} />
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
