import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from './AuthContext.jsx'
import { can } from './permissions.js'

// Which incidents the signed-in user is allowed to see.
export function useVisibleIncidents() {
  const { incidents } = useIncidents()
  const { user } = useAuth()
  if (!user) return []
  if (can(user.role, 'viewAllIncidents')) return incidents
  if (can(user.role, 'viewAssignedIncidents')) return incidents.filter((i) => i.responderId === user.responderId)
  return incidents.filter((i) => i.reportedBy === user.id)
}
