import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, Popup, Circle, Polyline, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, MousePointerClick, Footprints, X } from 'lucide-react'
import { shelterStatus } from '../data/mockData.js'
import { useShelters } from '../context/SheltersContext.jsx'
import { MAP_CENTER, SEVERITY_COLORS } from '../data/mapData.js'
import { api } from '../api.js'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can } from '../auth/permissions.js'
import { useVisibleIncidents } from '../auth/useVisibleIncidents.js'
import './MapPage.css'

// Simple colored circle markers (avoids Leaflet's default image icon problem in Vite).
const pin = (color, label, extra = '') =>
  L.divIcon({
    className: '',
    html: `<div class="mk ${extra}" style="background:${color}">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  })

const SHELTER_COLORS = { green: '#1f9d55', orange: '#e8710a', red: '#d62839' }

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 16)
  }, [target, map])
  return null
}

function ClickPicker({ active, onPick }) {
  useMapEvents({
    click(e) {
      if (active) onPick([e.latlng.lat, e.latlng.lng])
    },
  })
  return null
}

// Straight-line distance in meters (used only when the routing service is unreachable).
function haversine(a, b) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b[0] - a[0])
  const dLng = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

const fmtDist = (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`)
const fmtTime = (s) => `${Math.max(1, Math.round(s / 60))} min`

export default function MapPage() {
  const [filters, setFilters] = useState({ zones: true, shelters: true, incidents: true, responders: true })
  const [userPos, setUserPos] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [picking, setPicking] = useState(false)
  const [route, setRoute] = useState(null)
  const [routing, setRouting] = useState(false)
  const { responders } = useIncidents()
  const { shelters } = useShelters()
  const [hazardZones, setHazardZones] = useState([])

  useEffect(() => {
    api.get('/api/hazard-zones').then(setHazardZones).catch(() => {})
  }, [])
  const incidents = useVisibleIncidents()
  const { user } = useAuth()
  const showResponders = can(user.role, 'viewResponders')
  const [params] = useSearchParams()

  // Opened from a report or the incident list: fly to that incident.
  useEffect(() => {
    const ref = params.get('focus')
    const found = ref && incidents.find((i) => i.ref === ref)
    if (found) setFlyTarget([found.lat, found.lng])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const toggle = (key) => setFilters((f) => ({ ...f, [key]: !f[key] }))

  // Real browser GPS. The browser will ask the person for permission.
  const locate = () => {
    if (!navigator.geolocation) {
      setIsError(true)
      setMessage('Your browser does not support location. Use "Pick on map" instead.')
      return
    }
    setIsError(false)
    setMessage('Finding your location...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = [pos.coords.latitude, pos.coords.longitude]
        setUserPos(p)
        setFlyTarget(p)
        setRoute(null)
        setMessage(`Location found (accuracy about ${Math.round(pos.coords.accuracy)} m).`)
      },
      (err) => {
        setIsError(true)
        setMessage(
          err.code === 1
            ? 'Location permission was denied. Allow it in your browser, or use "Pick on map".'
            : 'Could not get your location. Try again, or use "Pick on map".'
        )
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const pickLocation = (p) => {
    setUserPos(p)
    setPicking(false)
    setRoute(null)
    setIsError(false)
    setMessage('Location set manually from the map.')
  }

  // Walking route: tries the public OpenStreetMap walking router, falls back to a straight line.
  const getRoute = async (shelter) => {
    if (!userPos) {
      setIsError(true)
      setMessage('Set your location first, then choose a shelter.')
      return
    }
    setRouting(true)
    const dest = [shelter.lat, shelter.lng]
    try {
      const url =
        `https://routing.openstreetmap.de/routed-foot/route/v1/foot/` +
        `${userPos[1]},${userPos[0]};${dest[1]},${dest[0]}?overview=full&geometries=geojson`
      const res = await fetch(url)
      if (!res.ok) throw new Error('bad response')
      const data = await res.json()
      const r = data.routes[0]
      setRoute({
        shelter,
        points: r.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
        distance: r.distance,
        duration: r.duration,
        approx: false,
      })
    } catch {
      const d = haversine(userPos, dest)
      setRoute({ shelter, points: [userPos, dest], distance: d, duration: d / 1.4, approx: true })
    }
    setRouting(false)
    setIsError(false)
    setMessage('')
  }

  return (
    <div className="map-layout">
      <div className={`map-box ${picking ? 'picking' : ''}`}>
        <MapContainer center={MAP_CENTER} zoom={15} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FlyTo target={flyTarget} />
          <ClickPicker active={picking} onPick={pickLocation} />

          {filters.zones &&
            hazardZones.map((z) => (
              <Circle
                key={z.id}
                center={z.center}
                radius={z.radius}
                pathOptions={{ color: SEVERITY_COLORS[z.severity], fillColor: SEVERITY_COLORS[z.severity], fillOpacity: 0.25 }}
              >
                <Popup>
                  <div className="pop">
                    <h4>{z.name}</h4>
                    <p>Hazard: {z.type}</p>
                    <p>Severity: {z.severity}</p>
                  </div>
                </Popup>
              </Circle>
            ))}

          {filters.shelters &&
            shelters.map((s) => {
              const st = shelterStatus(s)
              return (
                <Marker key={s.id} position={[s.lat, s.lng]} icon={pin(SHELTER_COLORS[st.tone], 'S')}>
                  <Popup>
                    <div className="pop">
                      <h4>{s.name}</h4>
                      <p>{s.address}</p>
                      <p>Status: <strong>{st.label}</strong></p>
                      <p>Available: {Math.max(0, s.capacity - s.occupancy)} of {s.capacity}</p>
                      <p>Occupancy: {st.pct}% ({s.occupancy} people)</p>
                      <button className="btn btn--sm" onClick={() => getRoute(s)}>
                        <Footprints size={16} /> Walking route here
                      </button>
                    </div>
                  </Popup>
                </Marker>
              )
            })}

          {filters.incidents &&
            incidents.map((i) => (
              <Marker key={i.ref} position={[i.lat, i.lng]} icon={pin('#d62839', '!')}>
                <Popup>
                  <div className="pop">
                    <h4>{i.type}</h4>
                    <p>{i.ref}</p>
                    <p>Status: {i.status}</p>
                    <p>Urgency: {i.urgency}</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {showResponders && filters.responders &&
            responders.map((r) => (
              <Marker key={r.id} position={[r.lat, r.lng]} icon={pin('#0b2545', 'R')}>
                <Popup>
                  <div className="pop">
                    <h4>{r.name}</h4>
                    <p>Unit: {r.unit}</p>
                    <p>{r.available ? 'Available' : 'Busy'}</p>
                    <p>Simulated position (demo)</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {userPos && (
            <Marker position={userPos} icon={pin('#1d467f', '', 'mk--user')} zIndexOffset={1000}>
              <Popup>Your location</Popup>
            </Marker>
          )}

          {route && (
            <Polyline
              positions={route.points}
              pathOptions={{ color: '#1d467f', weight: 5, dashArray: route.approx ? '8 8' : undefined }}
            />
          )}
        </MapContainer>
      </div>

      <aside className="map-side">
        <section className="card">
          <h3 className="side-title">My location</h3>
          <div className="btn-col">
            <button className="btn btn--sm" onClick={locate}>
              <LocateFixed size={16} /> Use my GPS location
            </button>
            <button
              className={`btn btn--sm btn--ghost ${picking ? 'btn--active' : ''}`}
              onClick={() => setPicking((p) => !p)}
            >
              <MousePointerClick size={16} /> {picking ? 'Click the map now...' : 'Pick on map'}
            </button>
          </div>
          {message && <p className={`note ${isError ? 'note--err' : ''}`}>{message}</p>}
        </section>

        <section className="card">
          <h3 className="side-title">Show on map</h3>
          <div className="filters">
            <label><input type="checkbox" checked={filters.zones} onChange={() => toggle('zones')} /> Hazard zones</label>
            <label><input type="checkbox" checked={filters.shelters} onChange={() => toggle('shelters')} /> Evacuation centers</label>
            <label><input type="checkbox" checked={filters.incidents} onChange={() => toggle('incidents')} /> Reported incidents</label>
            {showResponders && <label><input type="checkbox" checked={filters.responders} onChange={() => toggle('responders')} /> Responders</label>}
          </div>
        </section>

        {(route || routing) && (
          <section className="card route-box">
            <h3 className="side-title">Walking route</h3>
            {routing ? (
              <p className="note">Finding route...</p>
            ) : (
              <>
                <dl>
                  <dt>To</dt><dd>{route.shelter.name}</dd>
                  <dt>Distance</dt><dd>{fmtDist(route.distance)}</dd>
                  <dt>Walking</dt><dd>about {fmtTime(route.duration)}</dd>
                </dl>
                {route.approx && (
                  <p className="note">Routing service unavailable. Showing a straight-line estimate, not a real walking path.</p>
                )}
                <button className="btn btn--sm btn--ghost" style={{ marginTop: 10 }} onClick={() => setRoute(null)}>
                  <X size={16} /> Clear route
                </button>
              </>
            )}
          </section>
        )}

        <section className="card">
          <h3 className="side-title">Legend</h3>
          <div className="legend" style={{ marginTop: 0 }}>
            <span><i className="dot dot--green" />Shelter: available</span>
            <span><i className="dot dot--orange" />Nearly full</span>
            <span><i className="dot dot--red" />Full / incident</span>
            <span><i className="dot dot--navy" />Responder</span>
          </div>
          <p className="note">Hazard zones are colored by severity: red high, orange medium, yellow low. All map data is sample data.</p>
        </section>
      </aside>
    </div>
  )
}
