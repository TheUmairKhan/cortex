import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Terminal } from 'lucide-react'
import { ToolCallItem } from './ToolCallItem'

export function ToolExecutionPanel() {
  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/40">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-emerald-500" />
          <CardTitle className="text-lg">Tool Execution</CardTitle>
        </div>
        <CardDescription>
          Watch PTC orchestrate tools in real-time
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className="space-y-3 max-h-[160px] overflow-y-auto pr-1"
          data-tool-list
        >
          <ToolCallItem name="get_team_members" description="Fetch employee records" />
          <ToolCallItem name="get_projects" description="Fetch project data" />
          <ToolCallItem name="get_incidents" description="Fetch incident reports" />
          <ToolCallItem name="get_budgets" description="Fetch budget data" />
          <ToolCallItem name="get_customer_feedback" description="Fetch customer feedback" />
          <ToolCallItem name="get_deployments" description="Fetch deployment history" />
        </div>
      </CardContent>
    </Card>
  )
}
