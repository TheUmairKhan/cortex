export function AppHeader() {
  return (
    <header className="border-b border-border/40 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/umair_logo.png" alt="Logo" className="h-10 w-auto brightness-0 invert opacity-90" />
          <div>
            <h1 className="text-lg font-bold text-foreground">Cortex</h1>
            <p className="text-xs text-muted-foreground">Internal AI assistant for team operations & insights</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-muted-foreground">All Systems Operational</span>
          </div>
        </div>
      </div>
    </header>
  )
}
