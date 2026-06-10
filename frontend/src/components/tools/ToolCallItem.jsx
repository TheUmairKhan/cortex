export function ToolCallItem({ name, description }) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
      <div className="w-2 h-2 rounded-full bg-emerald-500" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-mono text-foreground truncate">{name}</p>
        <p className="text-xs text-muted-foreground truncate">{description}</p>
      </div>
    </div>
  )
}
