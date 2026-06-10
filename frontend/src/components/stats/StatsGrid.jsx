import { useEffect, useState } from 'react'
import { Activity, AlertTriangle, Users, Zap } from 'lucide-react'
import { StatCard } from './StatCard'

const apiUrl = import.meta.env.VITE_API_URL

export function StatsGrid() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    if (!apiUrl) return
    let isActive = true

    const fetchStats = async () => {
      try {
        const [teamRes, projectRes, incidentRes] = await Promise.all([
          fetch(`${apiUrl}/tools/team-members`),
          fetch(`${apiUrl}/tools/projects`),
          fetch(`${apiUrl}/tools/incidents`),
        ])
        const [team, projects, incidents] = await Promise.all([
          teamRes.json(),
          projectRes.json(),
          incidentRes.json(),
        ])

        const openIncidents = incidents.data.filter(i => i.status !== 'resolved')
        const p0Count = incidents.data.filter(i => i.severity === 'P0' && i.status !== 'resolved').length

        if (!isActive) return
        setStats({
          teamCount: team.count,
          projectCount: projects.count,
          openIncidents: openIncidents.length,
          p0Incidents: p0Count,
          activeProjects: projects.data.filter(p => p.status === 'active').length,
        })
      } catch (err) {
        console.error('Failed to fetch stats:', err)
      }
    }

    fetchStats()

    return () => {
      isActive = false
    }
  }, [apiUrl])

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <StatCard
        icon={<Users className="w-5 h-5" />}
        label="Team Members"
        value={stats?.teamCount ?? '-'}
        color="violet"
      />
      <StatCard
        icon={<Activity className="w-5 h-5" />}
        label="Active Projects"
        value={stats?.activeProjects ?? '-'}
        color="blue"
      />
      <StatCard
        icon={<AlertTriangle className="w-5 h-5" />}
        label="Open Incidents"
        value={stats?.openIncidents ?? '-'}
        color="amber"
        alert={stats?.openIncidents > 5}
      />
      <StatCard
        icon={<Zap className="w-5 h-5" />}
        label="P0 Critical"
        value={stats?.p0Incidents ?? '-'}
        color="red"
        alert={stats?.p0Incidents > 0}
      />
    </div>
  )
}
