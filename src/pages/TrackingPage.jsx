import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Check, ShieldCheck, UserPlus, Send, Flag, CircleCheck, MapPin } from 'lucide-react'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can } from '../auth/permissions.js'
import { useVisibleIncidents } from '../auth/useVisibleIncidents.js'
import { STATUSES } from '../data/incidentsSeed.js'
import { distanceMeters } from '../utils/geo.js'
import './Tracking.css'

const pin = (color, label) =>
  L.divIcon({
    className: '',
    html: `<div class="mk" style="background:${color}">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  })

const statusClass = (s) => `status status--${s.replace(' ', '').toLowerCase()}`

// Fits the map to the incident (and responder) when a different incident is selected.
function Fit({ incidentRef, points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 16)
    else map.fitBounds(points, { padding: [50, 50], maxZoom: 17 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incidentRef])
  return null
}

function Timeline({ incident }) {
  const current = STATUSES.indexOf(incident.status)
  const timeOf = (status) => {
    const h = (incident.history || []).find((x) => x.status === status)
    const at = h ? h.at : status === 'Reported' ? incident.createdAt : null
    return at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''
  }
  return (
    <ol className="timeline">
      {STATUSES.map((s, i) => {
        const state = i < current || (i === current && s === 'Resolved') ? 'done' : i === current ? 'now' : 'todo'
        return (
          <li key={s} className={`tl tl--${state}`}>
            <span className="tl__dot">{state === 'done' ? <Check size={15} /> : i + 1}</span>
            <span className="tl__label">
              {s}
              <span className="tl__time">{timeOf(s) || (state === 'todo' ? 'Waiting' : '')}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export default function TrackingPage() {
  const {
    responders, speed, setSpeed,
    verifyIncident, assignResponder, dispatchResponder, markOnScene, resolveIncident,
  } = useIncidents()
  const incidents = useVisibleIncidents()
  const { user } = useAuth()
  const role = user.role
  const [params, setParams] = useSearchParams()
  const [pick, setPick] = useState('')

  const ordered = [...incidents].sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved'))
  const selected = incidents.find((i) => i.ref === params.get('ref')) || ordered[0]

  if (!selected) {
    return (
      <div className="card empty">
        <h1>No incidents yet</h1>
        <p>Reports will appear here once they are submitted.</p>
        {can(role, 'submitReport') && <Link to="/report" className="btn">Report a hazard</Link>}
      </div>
    )
  }

  const responder = responders.find((r) => r.id === selected.responderId)
  const free = responders.filter((r) => r.available)
  const chosen = free.some((r) => String(r.id) === pick) ? pick : String(free[0]?.id ?? '')
  const dist = responder ? distanceMeters(responder, selected) : null
  const etaSec = dist != null ? Math.ceil(dist / (15 * speed)) : null
  const canAct =
    (selected.status === 'Reported' && can(role, 'verifyIncident')) ||
    (selected.status === 'Verified' && can(role, 'assignResponder')) ||
    (['Assigned', 'En Route', 'On Scene'].includes(selected.status) && can(role, 'updateResponseStatus'))

  const responderState = {
    Assigned: 'Assigned, waiting for dispatch',
    'En Route': 'Moving to the scene (simulated)',
    'On Scene': 'On scene',
    Resolved: 'Finished. Available again.',
  }[selected.status]

  const points = [[selected.lat, selected.lng]]
  if (responder) points.push([responder.lat, responder.lng])

  return (
    <div className="stack">
      <div className="sim-note">
        <strong>Simulation:</strong> responder movement here is a timer-driven demonstration. It is not real-time GPS tracking.
      </div>

      <div className="track-layout">
        <section className="card">
          <h3 className="card__title">Incidents</h3>
          <div className="track-list">
            {ordered.map((i) => {
              const r = responders.find((x) => x.id === i.responderId)
              return (
                <button
                  key={i.ref}
                  className={`track-item ${i.ref === selected.ref ? 'track-item--on' : ''}`}
                  onClick={() => setParams({ ref: i.ref })}
                >
                  <div className="track-item__row">
                    <strong>{i.type}</strong>
                    <span className={statusClass(i.status)}>{i.status}</span>
                  </div>
                  <small className="mono">{i.ref}</small>
                  <small>{r ? `Responder: ${r.name}` : 'No responder assigned'}</small>
                </button>
              )
            })}
          </div>
        </section>

        <div className="stack">
          <section className="card">
            <div className="track-head">
              <div>
                <h2>{selected.type} <span className="mono">{selected.ref}</span></h2>
                <small className="note">{selected.place}</small>
              </div>
              <span className={`urg urg--${selected.urgency}`}>{selected.urgency}</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <Timeline incident={selected} />
            </div>
          </section>

          <div className="detail-grid">
            <section className="card">
              <h3 className="card__title">Assigned responder</h3>
              {responder ? (
                <dl className="kv">
                  <dt>Name</dt><dd>{responder.name}</dd>
                  <dt>Unit</dt><dd>{responder.unit}</dd>
                  <dt>State</dt><dd>{responderState}</dd>
                  {(selected.status === 'En Route' || selected.status === 'Assigned') && (
                    <>
                      <dt>Distance</dt><dd>{Math.round(dist)} m</dd>
                      <dt>ETA</dt><dd>about {etaSec} s (simulated)</dd>
                    </>
                  )}
                </dl>
              ) : (
                <p className="note">No responder yet. Verify the incident, then assign one.</p>
              )}
            </section>

            <section className="card">
              <h3 className="card__title">Update status</h3>
              <p className="note" style={{ marginTop: 0, marginBottom: 12 }}>
                You only see the actions your role allows.
              </p>

              {selected.status === 'Reported' && can(role, 'verifyIncident') && (
                <button className="btn" onClick={() => verifyIncident(selected.ref)}>
                  <ShieldCheck size={18} /> Verify incident
                </button>
              )}

              {selected.status === 'Verified' && can(role, 'assignResponder') && (
                free.length ? (
                  <div className="ctrl-row">
                    <select value={chosen} onChange={(e) => setPick(e.target.value)} aria-label="Choose responder">
                      {free.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.unit})</option>)}
                    </select>
                    <button className="btn" onClick={() => assignResponder(selected.ref, Number(chosen))}>
                      <UserPlus size={18} /> Assign responder
                    </button>
                  </div>
                ) : (
                  <p className="note note--err">All responders are busy. Resolve another incident first.</p>
                )
              )}

              {selected.status === 'Assigned' && can(role, 'updateResponseStatus') && (
                <button className="btn" onClick={() => dispatchResponder(selected.ref)}>
                  <Send size={18} /> Dispatch responder
                </button>
              )}

              {selected.status === 'En Route' && can(role, 'updateResponseStatus') && (
                <>
                  <button className="btn btn--ghost" onClick={() => markOnScene(selected.ref)}>
                    <Flag size={18} /> Mark on scene now
                  </button>
                  <p className="note">Or wait: the status changes by itself when the simulated responder arrives.</p>
                </>
              )}

              {selected.status === 'On Scene' && can(role, 'updateResponseStatus') && (
                <button className="btn" onClick={() => resolveIncident(selected.ref)}>
                  <CircleCheck size={18} /> Mark resolved
                </button>
              )}

              {selected.status === 'Resolved' && <p className="note" style={{ marginTop: 0 }}>This incident is resolved.</p>}

              {selected.status !== 'Resolved' && !canAct && <p className="note" style={{ marginTop: 0 }}>No action is available to your role at this step.</p>}

              <div style={{ marginTop: 18 }}>
                <span className="note" style={{ display: 'block', marginTop: 0, marginBottom: 6 }}>Simulation speed</span>
                <div className="seg">
                  {[1, 2, 4].map((s) => (
                    <button key={s} className={speed === s ? 'seg--on' : ''} onClick={() => setSpeed(s)}>{s}x</button>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <section className="card">
            <div className="track-head" style={{ marginBottom: 12 }}>
              <h3 className="card__title" style={{ margin: 0 }}>Live view</h3>
              <Link to={`/map?focus=${selected.ref}`} className="btn btn--sm btn--ghost" style={{ width: 'auto' }}>
                <MapPin size={16} /> Open full map
              </Link>
            </div>
            <div className="track-map">
              <MapContainer center={points[0]} zoom={16} scrollWheelZoom>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <Fit incidentRef={selected.ref} points={points} />
                <Marker position={[selected.lat, selected.lng]} icon={pin('#d62839', '!')}>
                  <Popup>{selected.type} ({selected.ref})</Popup>
                </Marker>
                {responder && (
                  <>
                    <Marker position={[responder.lat, responder.lng]} icon={pin('#0b2545', 'R')} zIndexOffset={500}>
                      <Popup>{responder.name} (simulated position)</Popup>
                    </Marker>
                    {(selected.status === 'Assigned' || selected.status === 'En Route') && (
                      <Polyline
                        positions={[[responder.lat, responder.lng], [selected.lat, selected.lng]]}
                        pathOptions={{ color: '#1d467f', weight: 3, dashArray: '6 8' }}
                      />
                    )}
                  </>
                )}
              </MapContainer>
            </div>
            <p className="note">The dashed line is a straight-line guide, not a road route.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
