import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChevronRight } from 'lucide-react'

const defaultQueries = [
  'List all open P0 incidents',
  'Which teams have the most incidents?',
  'Find projects with overdue deadlines',
  'Who is on-call for infrastructure?',
]

export function ExampleQueries({ queries = defaultQueries, onSelectQuery }) {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/40">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Example Queries</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {queries.map((query, i) => (
          <button
            key={i}
            onClick={() => onSelectQuery?.(query)}
            className="w-full text-left text-sm px-3 py-2 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors flex items-center justify-between group"
          >
            <span className="text-muted-foreground group-hover:text-foreground transition-colors">
              {query}
            </span>
            <ChevronRight className="w-4 h-4 text-muted-foreground/50 group-hover:text-foreground/50" />
          </button>
        ))}
      </CardContent>
    </Card>
  )
}
