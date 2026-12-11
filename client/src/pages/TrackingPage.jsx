import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Marker, Polyline, Popup, useMap } from 'react-leaflet'
import { ShieldCheck, UserPlus, Send, Flag, CircleCheck, MapPin } from 'lucide-react'
import BarangayMap from '../components/map/BarangayMap.jsx'
import { pin } from '../components/map/markers.js'
import StatusTimeline from '../components/incidents/StatusTimeline.jsx'
import { StatusBadge, UrgencyBadge } from '../components/common/Badges.jsx'
import { LoadingState, EmptyState } from '../components/common/States.jsx'
import { api } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { SIM_SPEEDS } from '../config/constants.js'
import { remainingMeters, fmtDistance } from '../utils/geo.js'
import { placeLabel } from '../utils/format.js'

// Zooms to the incident (and responder) when a different incident is selected.
function FitTo({ incidentRef, points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 16)
    else map.fitBounds(points, { padding: [50, 50], maxZoom: 17 })
  }, [incidentRef]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

export default function TrackingPage() {
  const { can } = useAuth()
  const {
    incidents, responders, speed, loaded, setSpeed,
    verifyIncident, assignResponder, dispatchResponder, markOnScene, resolveIncident,
  } = useIncidents()
  const [params, setParams] = useSearchParams()
  const [pick, setPick] = useState('')
  const [route, setRoute] = useState(null)

  const ordered = [...incidents].sort((a, b) => (a.status === 'Resolved') - (b.status === 'Resolved'))
  const selected = incidents.find((i) => i.ref === params.get('ref')) || ordered[0]
  const selectedRef = selected?.ref
  const selectedStatus = selected?.status

  // While the responder is En Route, load the real road route they are following.
  useEffect(() => {
    if (!selectedRef || selectedStatus !== 'En Route') {
      setRoute(null)
      return undefined
    }
    let cancelled = false
    api.get(`/api/incidents/${selectedRef}/route`).then((r) => !cancelled && setRoute(r)).catch(() => {})
    return () => { cancelled = true }
  }, [selectedRef, selectedStatus])

  if (!loaded) return <LoadingState text="Loading incidents..." />
  if (!selected) {
    return (
      <div className="card">
        <EmptyState title="No incidents to track" text="When a report is submitted, you can follow it here.">
          {can('submitReport') && <Link to="/report" className="btn btn--sm" style={{ width: 'auto' }}>Report a hazard</Link>}
        </EmptyState>
      </div>
    )
  }

  const responder = responders.find((r) => r.id === selected.responderId)
  const free = responders.filter((r) => r.available)
  const chosen = free.some((r) => String(r.id) === pick) ? pick : String(free[0]?.id ?? '')

  const remaining = route && responder ? remainingMeters(route.path, [responder.lat, responder.lng]) : null
  const etaSeconds = remaining != null ? Math.ceil(remaining / ((route.distance / route.duration) * speed)) : null

  const stateText = {
    Assigned: 'Assigned, waiting for dispatch',
    'En Route': 'Traveling along the road route (simulated)',
    'On Scene': 'On scene',
    Resolved: 'Finished. Heading back to base.',
  }[selected.status]

  const canVerify = selected.status === 'Reported' && can('verifyIncident')
  const canAssign = selected.status === 'Verified' && can('assignResponder')
  const canStep = ['Assigned', 'En Route', 'On Scene'].includes(selected.status) && can('updateResponseStatus')
  const points = [[selected.lat, selected.lng]]
  if (responder && selected.status !== 'Resolved') points.push([responder.lat, responder.lng])

  return (
    <div className="stack">
      <div className="sim-note">
        <strong>Simulation:</strong> the responder's movement is simulated along the real road route. It is not live GPS from a phone.
      </div>

      <div className="track-layout">
        <section className="card">
          <h3 className="card__title">Incidents</h3>
          <div className="track-list">
            {ordered.map((i) => {
              const r = responders.find((x) => x.id === i.responderId)
              return (
                <button key={i.ref} className={`track-item ${i.ref === selected.ref ? 'track-item--on' : ''}`} onClick={() => setParams({ ref: i.ref })}>
                  <div className="track-item__row"><strong>{i.type}</strong><StatusBadge status={i.status} /></div>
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
                <small className="note">{placeLabel(selected)}</small>
              </div>
              <UrgencyBadge urgency={selected.urgency} />
            </div>
            <div style={{ marginTop: 18 }}><StatusTimeline incident={selected} /></div>
          </section>

          <div className="detail-grid">
            <section className="card">
              <h3 className="card__title">Assigned responder</h3>
              {responder ? (
                <dl className="kv">
                  <dt>Name</dt><dd>{responder.name}</dd>
                  <dt>Unit</dt><dd>{responder.unit}</dd>
                  <dt>State</dt><dd>{stateText}</dd>
                  {remaining != null && (
                    <>
                      <dt>Distance left</dt><dd>{fmtDistance(remaining)} by road</dd>
                      <dt>ETA</dt><dd>about {Math.max(1, Math.round(etaSeconds / 60))} min</dd>
                    </>
                  )}
                </dl>
              ) : (
                <p className="note">No responder yet. An officer verifies the report, then assigns a responder.</p>
              )}
            </section>

            <section className="card">
              <h3 className="card__title">Update status</h3>
              {canVerify && <button className="btn" onClick={() => verifyIncident(selected.ref)}><ShieldCheck size={18} /> Verify incident</button>}

              {canAssign && (free.length ? (
                <div className="ctrl-row">
                  <select value={chosen} onChange={(e) => setPick(e.target.value)} aria-label="Choose responder">
                    {free.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.unit})</option>)}
                  </select>
                  <button className="btn" onClick={() => assignResponder(selected.ref, Number(chosen))}><UserPlus size={18} /> Assign responder</button>
                </div>
              ) : <p className="note note--err">All responders are busy. Resolve another incident first.</p>)}

              {selected.status === 'Assigned' && can('updateResponseStatus') && (
                <button className="btn" onClick={() => dispatchResponder(selected.ref)}><Send size={18} /> Dispatch responder</button>
              )}

              {selected.status === 'En Route' && can('updateResponseStatus') && (
                <>
                  <button className="btn btn--ghost" onClick={() => markOnScene(selected.ref)}><Flag size={18} /> Confirm arrival now</button>
                  <p className="note">The status changes by itself when the responder reaches the scene.</p>
                </>
              )}

              {selected.status === 'On Scene' && can('updateResponseStatus') && (
                <button className="btn" onClick={() => resolveIncident(selected.ref)}><CircleCheck size={18} /> Mark resolved</button>
              )}

              {selected.status === 'Resolved' && <p className="note" style={{ marginTop: 0 }}>This incident is resolved.</p>}
              {selected.status !== 'Resolved' && !canVerify && !canAssign && !canStep && (
                <p className="note" style={{ marginTop: 0 }}>No action is available to your role at this step.</p>
              )}

              {can('updateResponseStatus') && (
                <div style={{ marginTop: 18 }}>
                  <span className="note" style={{ display: 'block', marginTop: 0, marginBottom: 6 }}>Travel speed (1x is real time)</span>
                  <div className="seg">
                    {SIM_SPEEDS.map((s) => <button key={s} className={speed === s ? 'seg--on' : ''} onClick={() => setSpeed(s)}>{s}x</button>)}
                  </div>
                </div>
              )}
            </section>
          </div>

          <section className="card">
            <div className="track-head" style={{ marginBottom: 12 }}>
              <h3 className="card__title" style={{ margin: 0 }}>Live view</h3>
              <Link to={`/map?focus=${selected.ref}`} className="btn btn--sm btn--ghost" style={{ width: 'auto' }}><MapPin size={16} /> Open full map</Link>
            </div>
            <div className="track-map">
              <BarangayMap>
                <FitTo incidentRef={selected.ref} points={points} />
                <Marker position={[selected.lat, selected.lng]} icon={pin('#d62839', '!')}><Popup>{selected.type} ({selected.ref})</Popup></Marker>
                {route && <Polyline positions={route.path} pathOptions={{ color: '#1d467f', weight: 5 }} />}
                {responder && selected.status !== 'Resolved' && (
                  <Marker position={[responder.lat, responder.lng]} icon={pin('#0b2545', 'R')} zIndexOffset={500}>
                    <Popup>{responder.name} (simulated position)</Popup>
                  </Marker>
                )}
              </BarangayMap>
            </div>
            <p className="note">The blue line is the real road route the responder follows.</p>
          </section>
        </div>
      </div>
    </div>
  )
}