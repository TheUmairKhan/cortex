import {
  Users,
  FolderKanban,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Search,
  DollarSign,
  MessageSquare,
  Rocket,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react'

/**
 * Formats tool results in a human-readable way based on the tool name.
 */
export function ToolResultFormatter({ toolName, result }) {
  if (!result) return null

  // Parse result if it's a string
  let data = result
  if (typeof result === 'string') {
    try {
      data = JSON.parse(result)
    } catch {
      return <pre className="text-xs text-zinc-300">{result}</pre>
    }
  }

  // Handle {data: [...], count: n} wrapper format
  const items = data?.data || data
  const count = data?.count

  if (!Array.isArray(items)) {
    // Fallback for non-array results
    return <pre className="text-xs text-zinc-300">{JSON.stringify(data, null, 2)}</pre>
  }

  if (items.length === 0) {
    return <p className="text-xs text-zinc-400 italic">No results found</p>
  }

  switch (toolName) {
    case 'get_team_members':
      return <TeamMembersResult members={items} count={count} />
    case 'get_projects':
      return <ProjectsResult projects={items} count={count} />
    case 'get_incidents':
      return <IncidentsResult incidents={items} count={count} />
    case 'get_budgets':
      return <BudgetsResult budgets={items} count={count} />
    case 'get_customer_feedback':
      return <CustomerFeedbackResult feedback={items} count={count} />
    case 'get_deployments':
      return <DeploymentsResult deployments={items} count={count} />
    default:
      return <pre className="text-xs text-zinc-300">{JSON.stringify(data, null, 2)}</pre>
  }
}

function TeamMembersResult({ members, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <Users className="w-3 h-3" />
        <span>{count ?? members.length} team member{(count ?? members.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
          <thead>
            <tr className="text-left text-zinc-500 border-b border-zinc-700">
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">ID</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Name</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Email</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Department</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Role</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Level</th>
              <th className="pb-2 font-medium whitespace-nowrap">Manager ID</th>
            </tr>
          </thead>
          <tbody className="text-zinc-300">
            {members.map((member) => (
              <tr key={member.id} className="border-b border-zinc-800 last:border-0">
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{member.id}</td>
                <td className="py-2 pr-4 font-medium text-zinc-200 whitespace-nowrap">{member.name}</td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{member.email}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <DepartmentBadge department={member.department} />
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">{member.role}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <span className="px-1.5 py-0.5 bg-zinc-700 rounded text-zinc-300">
                    {member.level}
                  </span>
                </td>
                <td className="py-2 font-mono text-zinc-400 whitespace-nowrap">{member.manager_id || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
    </div>
  )
}

function ProjectsResult({ projects, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <FolderKanban className="w-3 h-3" />
        <span>{count ?? projects.length} project{(count ?? projects.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
          <thead>
            <tr className="text-left text-zinc-500 border-b border-zinc-700">
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">ID</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Name</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Team</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Lead ID</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Status</th>
              <th className="pb-2 font-medium whitespace-nowrap">Started</th>
            </tr>
          </thead>
          <tbody className="text-zinc-300">
            {projects.map((project) => (
              <tr key={project.id} className="border-b border-zinc-800 last:border-0">
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{project.id}</td>
                <td className="py-2 pr-4 font-medium text-zinc-200 whitespace-nowrap">{project.name}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <DepartmentBadge department={project.team_id} />
                </td>
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{project.lead_id}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <StatusBadge status={project.status} />
                </td>
                <td className="py-2 text-zinc-400 whitespace-nowrap">
                  {formatDate(project.started_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
    </div>
  )
}

function IncidentsResult({ incidents, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <AlertTriangle className="w-3 h-3" />
        <span>{count ?? incidents.length} incident{(count ?? incidents.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
          <thead>
            <tr className="text-left text-zinc-500 border-b border-zinc-700">
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">ID</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Title</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Severity</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Status</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Service</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Project ID</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Assigned To</th>
              <th className="pb-2 pr-4 font-medium whitespace-nowrap">Created</th>
              <th className="pb-2 font-medium whitespace-nowrap">Resolved</th>
            </tr>
          </thead>
          <tbody className="text-zinc-300">
            {incidents.map((incident) => (
              <tr key={incident.id} className="border-b border-zinc-800 last:border-0">
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{incident.id}</td>
                <td className="py-2 pr-4 font-medium text-zinc-200 whitespace-nowrap">
                  {incident.title}
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <SeverityBadge severity={incident.severity} />
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <IncidentStatusBadge status={incident.status} />
                </td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{incident.service}</td>
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{incident.project_id}</td>
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{incident.assigned_to}</td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">
                  {formatDate(incident.created_at)}
                </td>
                <td className="py-2 text-zinc-400 whitespace-nowrap">
                  {incident.resolved_at ? formatDate(incident.resolved_at) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
    </div>
  )
}

function BudgetsResult({ budgets, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <DollarSign className="w-3 h-3" />
        <span>{count ?? budgets.length} budget{(count ?? budgets.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
        <thead>
          <tr className="text-left text-zinc-500 border-b border-zinc-700">
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Department</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Allocated</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Spent</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Utilization</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Q1</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Q2</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Q3</th>
            <th className="pb-2 font-medium whitespace-nowrap">Q4</th>
          </tr>
        </thead>
        <tbody className="text-zinc-300">
          {budgets.map((budget) => {
            const utilization = budget.allocated ? budget.spent / budget.allocated : null
            return (
              <tr key={budget.department} className="border-b border-zinc-800 last:border-0">
                <td className="py-2 pr-4 whitespace-nowrap">
                  <DepartmentBadge department={budget.department} />
                </td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{formatCurrencyK(budget.allocated)}</td>
                <td className="py-2 pr-4 text-zinc-200 whitespace-nowrap">{formatCurrencyK(budget.spent)}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-200">{formatPercent(utilization)}</span>
                    <BudgetStatusBadge utilization={utilization} />
                  </div>
                </td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{formatCurrencyK(budget.q1_spent)}</td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{formatCurrencyK(budget.q2_spent)}</td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{formatCurrencyK(budget.q3_spent)}</td>
                <td className="py-2 text-zinc-400 whitespace-nowrap">{formatCurrencyK(budget.q4_spent)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function CustomerFeedbackResult({ feedback, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <MessageSquare className="w-3 h-3" />
        <span>{count ?? feedback.length} feedback record{(count ?? feedback.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
        <thead>
          <tr className="text-left text-zinc-500 border-b border-zinc-700">
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Project</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">NPS</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Responses</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Trend</th>
            <th className="pb-2 font-medium whitespace-nowrap">Recent Comments</th>
          </tr>
        </thead>
        <tbody className="text-zinc-300">
          {feedback.map((item) => {
            const comments = item.recent_comments || []
            const preview = comments[0]?.comment || '—'
            const extraCount = Math.max(0, comments.length - 1)
            return (
              <tr key={item.project_id} className="border-b border-zinc-800 last:border-0">
                <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{item.project_id}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <NpsBadge nps={item.nps} />
                </td>
                <td className="py-2 pr-4 text-zinc-400 whitespace-nowrap">{item.responses}</td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  <TrendBadge trend={item.trend} />
                </td>
                <td className="py-2 text-zinc-300">
                  <span className="text-zinc-200">"{preview}"</span>
                  {extraCount > 0 && (
                    <span className="ml-2 text-zinc-500">+{extraCount} more</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function DeploymentsResult({ deployments, count }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <Rocket className="w-3 h-3" />
        <span>{count ?? deployments.length} deployment{(count ?? deployments.length) !== 1 ? 's' : ''}</span>
      </div>
      <table className="w-full min-w-max text-xs">
        <thead>
          <tr className="text-left text-zinc-500 border-b border-zinc-700">
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">ID</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Project</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Version</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Environment</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Status</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Rollback</th>
            <th className="pb-2 pr-4 font-medium whitespace-nowrap">Deployed By</th>
            <th className="pb-2 font-medium whitespace-nowrap">Deployed</th>
          </tr>
        </thead>
        <tbody className="text-zinc-300">
          {deployments.map((deployment) => (
            <tr key={deployment.id} className="border-b border-zinc-800 last:border-0">
              <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{deployment.id}</td>
              <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{deployment.project_id}</td>
              <td className="py-2 pr-4 text-zinc-200 whitespace-nowrap">{deployment.version}</td>
              <td className="py-2 pr-4 whitespace-nowrap">
                <EnvironmentBadge environment={deployment.environment} />
              </td>
              <td className="py-2 pr-4 whitespace-nowrap">
                <DeploymentStatusBadge status={deployment.status} />
              </td>
              <td className="py-2 pr-4 whitespace-nowrap">
                <RollbackBadge rollback={deployment.rollback} />
              </td>
              <td className="py-2 pr-4 font-mono text-zinc-400 whitespace-nowrap">{deployment.deployed_by}</td>
              <td className="py-2 text-zinc-400 whitespace-nowrap">
                {formatDateTime(deployment.deployed_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DepartmentBadge({ department }) {
  const colors = {
    engineering: 'bg-blue-500/20 text-blue-400',
    product: 'bg-purple-500/20 text-purple-400',
    design: 'bg-pink-500/20 text-pink-400',
    data: 'bg-cyan-500/20 text-cyan-400',
    infrastructure: 'bg-orange-500/20 text-orange-400',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-xs ${colors[department] || 'bg-zinc-700 text-zinc-300'}`}>
      {department}
    </span>
  )
}

function BudgetStatusBadge({ utilization }) {
  if (!Number.isFinite(utilization)) {
    return <span className="px-1.5 py-0.5 rounded text-xs bg-zinc-700 text-zinc-300">Unknown</span>
  }

  if (utilization > 1) {
    return <span className="px-1.5 py-0.5 rounded text-xs bg-red-500/20 text-red-400">Over</span>
  }

  if (utilization >= 0.9) {
    return <span className="px-1.5 py-0.5 rounded text-xs bg-amber-500/20 text-amber-400">At Risk</span>
  }

  return <span className="px-1.5 py-0.5 rounded text-xs bg-emerald-500/20 text-emerald-400">On Track</span>
}

function StatusBadge({ status }) {
  const colors = {
    active: 'bg-emerald-500/20 text-emerald-400',
    completed: 'bg-blue-500/20 text-blue-400',
    paused: 'bg-amber-500/20 text-amber-400',
    cancelled: 'bg-red-500/20 text-red-400',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-xs ${colors[status] || 'bg-zinc-700 text-zinc-300'}`}>
      {status}
    </span>
  )
}

function NpsBadge({ nps }) {
  const value = Number.isFinite(nps) ? nps : null
  const { color, label } = (() => {
    if (value === null) return { color: 'bg-zinc-700 text-zinc-300', label: '—' }
    if (value >= 50) return { color: 'bg-emerald-500/20 text-emerald-400', label: value }
    if (value >= 0) return { color: 'bg-amber-500/20 text-amber-400', label: value }
    return { color: 'bg-red-500/20 text-red-400', label: value }
  })()

  return <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${color}`}>{label}</span>
}

function SeverityBadge({ severity }) {
  const colors = {
    P0: 'bg-red-500/20 text-red-400 ring-1 ring-red-500/50',
    P1: 'bg-orange-500/20 text-orange-400',
    P2: 'bg-amber-500/20 text-amber-400',
    P3: 'bg-zinc-500/20 text-zinc-400',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${colors[severity] || 'bg-zinc-700 text-zinc-300'}`}>
      {severity}
    </span>
  )
}

function IncidentStatusBadge({ status }) {
  const config = {
    open: { color: 'bg-red-500/20 text-red-400', icon: AlertTriangle },
    investigating: { color: 'bg-amber-500/20 text-amber-400', icon: Search },
    resolved: { color: 'bg-emerald-500/20 text-emerald-400', icon: CheckCircle2 },
  }

  const { color, icon: Icon } = config[status] || { color: 'bg-zinc-700 text-zinc-300', icon: Clock }

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs ${color}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  )
}

function TrendBadge({ trend }) {
  const config = {
    improving: { color: 'bg-emerald-500/20 text-emerald-400', icon: TrendingUp },
    declining: { color: 'bg-red-500/20 text-red-400', icon: TrendingDown },
    stable: { color: 'bg-zinc-500/20 text-zinc-300', icon: Minus },
  }

  const { color, icon: Icon, label } = (() => {
    const entry = config[trend]
    if (entry) return { ...entry, label: trend }
    return { color: 'bg-zinc-700 text-zinc-300', icon: Minus, label: trend || 'unknown' }
  })()

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs ${color}`}>
      <Icon className="w-3 h-3" />
      {label}
    </span>
  )
}

function DeploymentStatusBadge({ status }) {
  const colors = {
    success: 'bg-emerald-500/20 text-emerald-400',
    failed: 'bg-red-500/20 text-red-400',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-xs ${colors[status] || 'bg-zinc-700 text-zinc-300'}`}>
      {status}
    </span>
  )
}

function RollbackBadge({ rollback }) {
  if (rollback) {
    return <span className="px-1.5 py-0.5 rounded text-xs bg-red-500/20 text-red-400">Yes</span>
  }

  return <span className="px-1.5 py-0.5 rounded text-xs bg-zinc-700 text-zinc-300">No</span>
}

function EnvironmentBadge({ environment }) {
  const colors = {
    production: 'bg-emerald-500/20 text-emerald-400',
    staging: 'bg-amber-500/20 text-amber-400',
  }

  return (
    <span className={`px-1.5 py-0.5 rounded text-xs ${colors[environment] || 'bg-zinc-700 text-zinc-300'}`}>
      {environment}
    </span>
  )
}

function formatDate(dateString) {
  if (!dateString) return '—'

  const date = new Date(dateString)
  const now = new Date()
  const diffDays = Math.floor((now - date) / (1000 * 60 * 60 * 24))

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays} days ago`

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatDateTime(dateString) {
  if (!dateString) return '—'
  const date = new Date(dateString)
  const time = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  return `${formatDate(dateString)} · ${time}`
}

function formatCurrencyK(amount) {
  if (!Number.isFinite(amount)) return '—'
  return `$${amount.toLocaleString('en-US')}k`
}

function formatPercent(value) {
  if (!Number.isFinite(value)) return '—'
  return `${Math.round(value * 100)}%`
}
