import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MessageSquare, Search, Trash2, Loader2, PanelLeftClose, X, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ConversationSidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  isLoading,
  generatingConversationIds,
  onCollapse,
  focusSearch,
  onSearchFocused
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [hoveredConversationId, setHoveredConversationId] = useState(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (focusSearch && searchInputRef.current) {
      searchInputRef.current.focus()
      onSearchFocused?.()
    }
  }, [focusSearch, onSearchFocused])

  const filteredConversations = conversations.filter(conv => {
    if (!searchQuery.trim()) return true
    const title = conv.title || 'New conversation'
    return title.toLowerCase().includes(searchQuery.toLowerCase())
  })

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-end pb-3 px-4">
        {onCollapse && (
          <Button
            size="icon"
            variant="ghost"
            onClick={onCollapse}
            title="Collapse sidebar"
            className="h-8 w-8 text-foreground"
          >
            <PanelLeftClose className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* New Chat Button */}
      <div className="px-4 pb-3">
        <Button
          variant="outline"
          onClick={onNewConversation}
          title="New conversation"
          className="w-full text-foreground gap-2 border-border/40"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </Button>
      </div>

      {/* Search */}
      <div className="px-4 pb-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            ref={searchInputRef}
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-8 bg-secondary/50 border-border/40 text-foreground placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation List */}
      <ScrollArea className="flex-1">
        <div>
          {isLoading && conversations.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No conversations yet</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p className="text-sm">No results found</p>
              <p className="text-xs mt-1">Try a different search</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isGenerating = generatingConversationIds.has(conv.id)
              const isHovered = conv.id === hoveredConversationId
              return (
                <div
                  key={conv.id}
                  className={`group relative px-3 py-2.5 cursor-pointer transition-colors flex items-center gap-2 border-l-2 ${
                    conv.id === activeConversationId
                      ? 'bg-violet-600/20 border-l-violet-500'
                      : 'border-l-transparent hover:bg-secondary/30'
                  }`}
                  onClick={() => onSelectConversation(conv.id)}
                  onMouseEnter={() => setHoveredConversationId(conv.id)}
                  onMouseLeave={() => setHoveredConversationId(null)}
                >
                  {isGenerating && (
                    <Loader2 className="w-3 h-3 animate-spin text-violet-500 flex-shrink-0" />
                  )}
                  <p className={cn(
                    "flex-1 text-[13px] truncate text-foreground pr-2",
                    isGenerating ? "max-w-[160px]" : "max-w-[180px]"
                  )}>
                    {conv.title || 'New conversation'}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      if (!isGenerating) {
                        onDeleteConversation(conv.id)
                      }
                    }}
                    disabled={isGenerating}
                    className={cn(
                      "absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-opacity",
                      isHovered
                        ? "opacity-100"
                        : "opacity-0 pointer-events-none",
                      isGenerating
                        ? "opacity-50 cursor-not-allowed"
                        : "hover:bg-red-500/20 text-muted-foreground hover:text-red-400"
                    )}
                    title={isGenerating ? "Cannot delete while generating" : "Delete conversation"}
                    aria-hidden={!isHovered}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
