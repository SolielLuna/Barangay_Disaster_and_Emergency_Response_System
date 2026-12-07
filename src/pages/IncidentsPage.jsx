import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, MapPin, Radio, RotateCcw } from 'lucide-react'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can } from '../auth/permissions.js'
import { useVisibleIncidents } from '../auth/useVisibleIncidents.js'
import { HAZARD_TYPES, STATUSES } from '../data/incidentsSeed.js'
import { timeAgo, formatDate } from '../utils/time.js'
import './Reports.css'

const statusClass = (s) => `status status--${s.replace(' ', '').toLowerCase()}`

export default function IncidentsPage() {
  const { resetDemo } = useIncidents()
  const incidents = useVisibleIncidents()
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [type, setType] = useState('All')
  const [scope, setScope] = useState('All')
  const [openRef, setOpenRef] = useState(null)

  const q = search.trim().toLowerCase()
  const shown = incidents.filter(
    (i) =>
      (status === 'All' || i.status === status) &&
      (type === 'All' || i.type === type) &&
      (scope === 'All' || i.reportedBy === user.id) &&
      (!q || `${i.ref} ${i.place} ${i.description}`.toLowerCase().includes(q))
  )

  const onReset = () => {
    if (window.confirm('Reset all incidents to the original demo data? Your reports will be removed.')) resetDemo()
  }

  return (
    <div className="stack">
      <section className="card">
        <div className="filter-bar">
          <input type="text" placeholder="Search reference, place, or description" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search incidents" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="All">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
            <option value="All">All hazard types</option>
            {HAZARD_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          {can(user.role, 'viewAllIncidents') && (
            <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Filter by owner">
              <option value="All">All reports</option>
              <option value="Mine">Reported by me</option>
            </select>
          )}
        </div>

        <div className="inc-list">
          {shown.length === 0 && (
            <p className="note">No incidents match these filters. <Link to="/report">Report a hazard</Link></p>
          )}
          {shown.map((i) => {
            const open = openRef === i.ref
            return (
              <article className="inc" key={i.ref}>
                <button className="inc__head" onClick={() => setOpenRef(open ? null : i.ref)} aria-expanded={open}>
                  <div className="inc__main">
                    <strong>{i.type} <span className="mono">{i.ref}</span> {i.reportedBy === user.id && <span className="mine-tag">Mine</span>}</strong>
                    <small>{i.place} · {timeAgo(i.createdAt)}</small>
                  </div>
                  <span className={`urg urg--${i.urgency}`}>{i.urgency}</span>
                  <span className={statusClass(i.status)}>{i.status}</span>
                  {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {open && (
                  <div className="inc__body">
                    <dl>
                      <dt>Description</dt><dd>{i.description}</dd>
                      <dt>Reported</dt><dd>{formatDate(i.createdAt)}</dd>
                      <dt>Location</dt><dd>{i.place} ({i.lat.toFixed(4)}, {i.lng.toFixed(4)})</dd>
                    </dl>
                    {i.photo && <img src={i.photo} alt="Incident" className="photo-preview" />}
                    <div className="row">
                      <Link to={`/map?focus=${i.ref}`} className="btn btn--sm" style={{ width: 'auto' }}>
                        <MapPin size={16} /> View on map
                      </Link>
                      <Link to={`/tracking?ref=${i.ref}`} className="btn btn--sm btn--ghost" style={{ width: 'auto' }}>
                        <Radio size={16} /> Track status
                      </Link>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      </section>

      {can(user.role, 'resetDemoData') && (
        <div>
          <button className="btn btn--ghost" onClick={onReset}>
            <RotateCcw size={16} /> Reset demo data
          </button>
        </div>
      )}
    </div>
  )
}
