import { Link } from 'react-router-dom'
import { Siren, UserRoundCheck, Home, CircleCheck, MapPin, TriangleAlert, Phone } from 'lucide-react'
import {
  ALERT_LEVELS, currentAlert, stats,
  announcements, shelters, shelterStatus,
} from '../data/mockData.js'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { timeAgo } from '../utils/time.js'

const statIcons = { active: Siren, resp: UserRoundCheck, shelters: Home, resolved: CircleCheck }

export default function Dashboard() {
  const level = ALERT_LEVELS[currentAlert.level]
  const { incidents, responders } = useIncidents()
  const activeCount = incidents.filter((i) => i.status !== 'Resolved').length
  const awaiting = incidents.filter((i) => i.status === 'Reported').length
  const resolvedCount = incidents.filter((i) => i.status === 'Resolved').length
  const liveStats = stats.map((s) =>
    s.id === 'active' ? { ...s, value: activeCount, hint: `${awaiting} awaiting verification` }
    : s.id === 'resp' ? { ...s, value: responders.length, hint: `${responders.filter((r) => r.available).length} available` }
    : s.id === 'resolved' ? { ...s, value: resolvedCount, hint: 'Total (demo)' }
    : s
  )

  return (
    <div className="stack">
      <section className="alert-hero" style={{ background: level.color }}>
        <div>
          <p className="alert-hero__small">Current alert level</p>
          <h1>{level.label}: {level.title}</h1>
          <p>{currentAlert.note}</p>
          <p className="alert-hero__action">{level.action}</p>
        </div>
        <div className="alert-hero__meta">
          <span>Issued {currentAlert.issuedAt}</span>
          <span>{currentAlert.issuedBy}</span>
        </div>
      </section>

      <div className="actions">
        <Link to="/report" className="btn btn--danger"><TriangleAlert size={18} /> Report a hazard</Link>
        <Link to="/map" className="btn"><MapPin size={18} /> Find evacuation center</Link>
        <Link to="/contacts" className="btn btn--ghost"><Phone size={18} /> Emergency contacts</Link>
      </div>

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

      <div className="grid-2">
        <section className="card">
          <h3 className="card__title">Situation map</h3>
          <div className="map-ph">
            <span className="pin pin--red" style={{ top: '30%', left: '28%' }} />
            <span className="pin pin--orange" style={{ top: '55%', left: '60%' }} />
            <span className="pin pin--green" style={{ top: '38%', left: '75%' }} />
            <span className="pin pin--navy" style={{ top: '70%', left: '35%' }} />
            <div className="map-ph__note">
              The live Leaflet map arrives in Phase 2. These pins are only a preview.
            </div>
          </div>
          <div className="legend">
            <span><i className="dot dot--red" />Incident</span>
            <span><i className="dot dot--orange" />Hazard zone</span>
            <span><i className="dot dot--green" />Shelter</span>
            <span><i className="dot dot--navy" />Responder</span>
          </div>
        </section>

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
      </div>

      <div className="grid-2">
        <section className="card">
          <h3 className="card__title">Recent incidents</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Reference</th><th>Type</th><th>Location</th><th>Status</th></tr>
              </thead>
              <tbody>
                {incidents.slice(0, 5).map((i) => (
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
        </section>

        <section className="card">
          <h3 className="card__title">Announcements</h3>
          <ul className="news">
            {announcements.map((a) => (
              <li key={a.id} style={{ borderLeftColor: ALERT_LEVELS[a.level].color }}>
                <div className="news__head">
                  <strong>{a.title}</strong>
                  <span className="news__level" style={{ color: ALERT_LEVELS[a.level].color }}>{a.level}</span>
                </div>
                <p>{a.message}</p>
                <small>{a.date}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
