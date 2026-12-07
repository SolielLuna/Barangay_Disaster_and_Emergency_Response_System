import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { seedIncidents, seedResponders } from '../data/incidentsSeed.js'
import { moveToward } from '../utils/geo.js'

// Incidents and responders live in React state and are saved in this browser's localStorage.
// Responder movement is a SIMULATION driven by a timer. It is not real GPS tracking.
const INC_KEY = 'bb_incidents_v3'
const RESP_KEY = 'bb_responders_v3'
const BASE_SPEED = 15 // simulated meters per second at 1x

const IncidentsContext = createContext(null)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore and use demo data
  }
  return fallback()
}

const withStatus = (incident, status) => ({
  ...incident,
  status,
  history: [...(incident.history || []), { status, at: new Date().toISOString() }],
})

export function IncidentsProvider({ children }) {
  const [incidents, setIncidents] = useState(() => load(INC_KEY, seedIncidents))
  const [responders, setResponders] = useState(() => load(RESP_KEY, seedResponders))
  const [speed, setSpeed] = useState(1)

  // Refs let the timer read the latest values without restarting.
  const incRef = useRef(incidents)
  const respRef = useRef(responders)
  const speedRef = useRef(speed)
  incRef.current = incidents
  respRef.current = responders
  speedRef.current = speed

  useEffect(() => {
    try { localStorage.setItem(INC_KEY, JSON.stringify(incidents)) } catch { /* storage full or blocked */ }
  }, [incidents])

  useEffect(() => {
    try { localStorage.setItem(RESP_KEY, JSON.stringify(responders)) } catch { /* storage full or blocked */ }
  }, [responders])

  // Simulation timer: once per second, move responders and detect arrival.
  useEffect(() => {
    const id = setInterval(() => {
      const step = BASE_SPEED * speedRef.current
      const arrived = []
      let changed = false

      const next = respRef.current.map((r) => {
        const inc = r.incidentRef ? incRef.current.find((i) => i.ref === r.incidentRef) : null
        let target = null
        if (inc && inc.status === 'En Route') target = { lat: inc.lat, lng: inc.lng }
        else if (!r.incidentRef && (r.lat !== r.homeLat || r.lng !== r.homeLng)) target = { lat: r.homeLat, lng: r.homeLng }
        if (!target) return r

        const m = moveToward(r, target, step)
        changed = true
        if (m.arrived && inc) arrived.push(inc.ref)
        return { ...r, lat: m.lat, lng: m.lng }
      })

      if (changed) setResponders(next)
      if (arrived.length) {
        setIncidents((prev) =>
          prev.map((i) => (arrived.includes(i.ref) && i.status === 'En Route' ? withStatus(i, 'On Scene') : i))
        )
      }
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const addIncident = (data) => {
    const year = new Date().getFullYear()
    const highest = incidents.reduce((m, i) => Math.max(m, parseInt(i.ref.split('-')[2], 10) || 0), 0)
    const now = new Date().toISOString()
    const incident = {
      ...data,
      ref: `BB-${year}-${String(highest + 1).padStart(4, '0')}`,
      status: 'Reported',
      responderId: null,
      createdAt: now,
      history: [{ status: 'Reported', at: now }],
    }
    setIncidents((prev) => [incident, ...prev])
    return incident
  }

  // Status actions. Each one only works from the correct previous status.
  const verifyIncident = (ref) =>
    setIncidents((p) => p.map((i) => (i.ref === ref && i.status === 'Reported' ? withStatus(i, 'Verified') : i)))

  const assignResponder = (ref, responderId) => {
    setIncidents((p) =>
      p.map((i) => (i.ref === ref && i.status === 'Verified' ? { ...withStatus(i, 'Assigned'), responderId } : i))
    )
    setResponders((p) => p.map((r) => (r.id === responderId ? { ...r, available: false, incidentRef: ref } : r)))
  }

  const dispatchResponder = (ref) =>
    setIncidents((p) => p.map((i) => (i.ref === ref && i.status === 'Assigned' ? withStatus(i, 'En Route') : i)))

  const markOnScene = (ref) => {
    const inc = incidents.find((i) => i.ref === ref)
    if (!inc || inc.status !== 'En Route') return
    setIncidents((p) => p.map((i) => (i.ref === ref ? withStatus(i, 'On Scene') : i)))
    setResponders((p) => p.map((r) => (r.incidentRef === ref ? { ...r, lat: inc.lat, lng: inc.lng } : r)))
  }

  const resolveIncident = (ref) => {
    setIncidents((p) => p.map((i) => (i.ref === ref && i.status === 'On Scene' ? withStatus(i, 'Resolved') : i)))
    setResponders((p) => p.map((r) => (r.incidentRef === ref ? { ...r, available: true, incidentRef: null } : r)))
  }

  const setAvailability = (id, available) =>
    setResponders((p) => p.map((r) => (r.id === id && !r.incidentRef ? { ...r, available } : r)))

  const resetDemo = () => {
    setIncidents(seedIncidents())
    setResponders(seedResponders())
  }

  return (
    <IncidentsContext.Provider
      value={{
        incidents, responders, speed, setSpeed,
        addIncident, setAvailability, verifyIncident, assignResponder, dispatchResponder, markOnScene, resolveIncident, resetDemo,
      }}
    >
      {children}
    </IncidentsContext.Provider>
  )
}

export function useIncidents() {
  const ctx = useContext(IncidentsContext)
  if (!ctx) throw new Error('useIncidents must be used inside IncidentsProvider')
  return ctx
}
