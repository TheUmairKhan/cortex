import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { PanelLeft, Plus, Search } from 'lucide-react'
import { ConversationSidebar } from './ConversationSidebar'

export function ConversationSidebarArea({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  generatingConversationIds,
  sidebarLoading
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [focusSearch, setFocusSearch] = useState(false)

  const handleSearchClick = () => {
    setFocusSearch(true)
    setCollapsed(false)
  }

  const handleSearchFocused = () => {
    setFocusSearch(false)
  }

  return (
    <aside
      className={`transition-all duration-300 ease-in-out flex-shrink-0 border-r border-border/40 overflow-hidden ${
        collapsed ? 'w-14' : 'w-60'
      }`}
    >
      <div className="h-full py-3">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1 pt-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              className="text-foreground h-9 w-9"
            >
              <PanelLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={onNewConversation}
              title="New conversation"
              className="text-foreground h-9 w-9"
            >
              <Plus className="w-5 h-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSearchClick}
              title="Search conversations"
              className="text-foreground h-9 w-9"
            >
              <Search className="w-5 h-5" />
            </Button>
          </div>
        ) : (
          <ConversationSidebar
            conversations={conversations}
            activeConversationId={activeConversationId}
            onSelectConversation={onSelectConversation}
            onNewConversation={onNewConversation}
            onDeleteConversation={onDeleteConversation}
            isLoading={sidebarLoading}
            generatingConversationIds={generatingConversationIds}
            onCollapse={() => setCollapsed(true)}
            focusSearch={focusSearch}
            onSearchFocused={handleSearchFocused}
          />
        )}
      </div>
    </aside>
  )
}
