import { Card, CardContent } from '@/components/ui/card'

const colors = {
  violet: 'from-violet-500/20 to-violet-500/5 text-violet-500',
  blue: 'from-blue-500/20 to-blue-500/5 text-blue-500',
  amber: 'from-amber-500/20 to-amber-500/5 text-amber-500',
  red: 'from-red-500/20 to-red-500/5 text-red-500',
}

export function StatCard({ icon, label, value, color, alert }) {
  return (
    <Card className={`bg-gradient-to-br ${colors[color]} border-border/40 ${alert ? 'ring-1 ring-red-500/50' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className={colors[color].split(' ').pop()}>
            {icon}
          </div>
          {alert && <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
        </div>
        <div className="mt-3">
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}
