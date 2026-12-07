import { Link } from 'react-router-dom'
import { Siren, UserRoundCheck, Home, CircleCheck, MapPin, TriangleAlert, Phone, BookOpen } from 'lucide-react'
import {
  ALERT_LEVELS, stats,
  shelterStatus,
} from '../data/mockData.js'
import { useShelters } from '../context/SheltersContext.jsx'
import AlertBanner from '../components/AlertBanner.jsx'
import { useAlerts } from '../context/AlertsContext.jsx'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can } from '../auth/permissions.js'
import { useVisibleIncidents } from '../auth/useVisibleIncidents.js'
import { timeAgo, formatDate } from '../utils/time.js'

const statIcons = { active: Siren, resp: UserRoundCheck, shelters: Home, resolved: CircleCheck }

export default function Dashboard() {
  const { broadcasts } = useAlerts()
  const { shelters } = useShelters()
  const { user } = useAuth()
  const role = user.role
  const { incidents: allIncidents, responders, setAvailability } = useIncidents()
  const visible = useVisibleIncidents()

  // System statistics use every incident. The table below only uses what this role may see.
  const activeCount = allIncidents.filter((i) => i.status !== 'Resolved').length
  const awaiting = allIncidents.filter((i) => i.status === 'Reported').length
  const resolvedCount = allIncidents.filter((i) => i.status === 'Resolved').length
  const liveStats = stats.map((s) =>
    s.id === 'active' ? { ...s, value: activeCount, hint: `${awaiting} awaiting verification` }
    : s.id === 'resp' ? { ...s, value: responders.length, hint: `${responders.filter((r) => r.available).length} available` }
    : s.id === 'shelters' ? { ...s, value: shelters.length, hint: `${shelters.filter((x) => shelterStatus(x).label !== 'Available').length} nearly full or full` }
    : s.id === 'resolved' ? { ...s, value: resolvedCount, hint: 'Total (demo)' }
    : s
  )

  const myResponder = can(role, 'updateAvailability') ? responders.find((r) => r.id === user.responderId) : null
  const tableTitle = can(role, 'viewAllIncidents') ? 'Recent incidents' : role === 'RESPONDER' ? 'My assignments' : 'My reports'

  return (
    <div className="stack">
      <AlertBanner />

      <div className="actions">
        {can(role, 'submitReport') && <Link to="/report" className="btn btn--danger"><TriangleAlert size={18} /> Report a hazard</Link>}
        {can(role, 'useMap') && <Link to="/map" className="btn"><MapPin size={18} /> Find evacuation center</Link>}
        {can(role, 'viewContacts') && <Link to="/contacts" className="btn btn--ghost"><Phone size={18} /> Emergency contacts</Link>}
        {can(role, 'viewInstructions') && <Link to="/instructions" className="btn btn--ghost"><BookOpen size={18} /> Emergency instructions</Link>}
      </div>

      {myResponder && (
        <section className="card">
          <h3 className="card__title">My responder status</h3>
          <div className="duty">
            <div>
              <strong>{myResponder.name}</strong> ({myResponder.unit})
              <div className="note" style={{ marginTop: 4 }}>
                {myResponder.incidentRef
                  ? `Responding to ${myResponder.incidentRef}. Finish the incident to change availability.`
                  : myResponder.available ? 'You are available for assignments.' : 'You are off duty and will not be assigned.'}
              </div>
            </div>
            <button
              className={`btn ${myResponder.available ? 'btn--ghost' : ''}`}
              disabled={!!myResponder.incidentRef}
              onClick={() => setAvailability(myResponder.id, !myResponder.available)}
            >
              {myResponder.available ? 'Go off duty' : 'Go available'}
            </button>
          </div>
        </section>
      )}

      {can(role, 'viewStats') && (
        <div className="grid-4">
          {liveStats.map((s) => {
            const Icon = statIcons[s.id]
            return (
              <div key={s.id} className={`card stat stat--${s.tone}`}>
                <div className="stat__icon"><Icon size={22} /></div>
                <div>
                  <div className="stat__value">{s.value}</div>
                  <div className="stat__label">{s.label}</div>
                  <div className="stat__hint">{s.hint}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <h3 className="card__title">Evacuation centers</h3>
          <ul className="shelters">
            {shelters.map((s) => {
              const st = shelterStatus(s)
              return (
                <li key={s.id}>
                  <div className="shelters__row">
                    <strong>{s.name}</strong>
                    <span className={`badge badge--${st.tone}`}>{st.label}</span>
                  </div>
                  <div className="bar"><div className={`bar__fill bar__fill--${st.tone}`} style={{ width: `${st.pct}%` }} /></div>
                  <small>{s.occupancy} of {s.capacity} occupied ({st.pct}%)</small>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h3 className="card__title">Announcements</h3>
            <Link to="/alerts" className="note" style={{ margin: 0 }}>View all</Link>
          </div>
          <ul className="news">
            {broadcasts.slice(0, 3).map((a) => (
              <li key={a.id} style={{ borderLeftColor: ALERT_LEVELS[a.level].color }}>
                <div className="news__head">
                  <strong>{a.title}</strong>
                  <span className="news__level" style={{ color: ALERT_LEVELS[a.level].color }}>{a.level}</span>
                </div>
                <p>{a.message}</p>
                <small>{formatDate(a.createdAt)}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <h3 className="card__title">{tableTitle}</h3>
        {visible.length === 0 ? (
          <p className="note" style={{ marginTop: 0 }}>Nothing to show yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Reference</th><th>Type</th><th>Location</th><th>Status</th></tr>
              </thead>
              <tbody>
                {visible.slice(0, 5).map((i) => (
                  <tr key={i.ref}>
                    <td className="mono">{i.ref}</td>
                    <td>{i.type}<small>{timeAgo(i.createdAt)}</small></td>
                    <td>{i.place}</td>
                    <td><span className={`status status--${i.status.replace(' ', '').toLowerCase()}`}>{i.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
