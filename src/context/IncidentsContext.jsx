import { createContext, useContext, useEffect, useState } from 'react'
import { seedIncidents } from '../data/incidentsSeed.js'

// Incidents are kept in React state and saved in this browser's localStorage.
// This is demo storage only: no server, and other devices cannot see these reports.
const KEY = 'bb_incidents_v1'
const IncidentsContext = createContext(null)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    // ignore and fall back to demo data
  }
  return seedIncidents()
}

export function IncidentsProvider({ children }) {
  const [incidents, setIncidents] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(incidents))
    } catch {
      // storage full or blocked: the app still works for this session
    }
  }, [incidents])

  const addIncident = (data) => {
    const year = new Date().getFullYear()
    const highest = incidents.reduce((m, i) => Math.max(m, parseInt(i.ref.split('-')[2], 10) || 0), 0)
    const incident = {
      ...data,
      ref: `BB-${year}-${String(highest + 1).padStart(4, '0')}`,
      status: 'Reported',
      mine: true,
      createdAt: new Date().toISOString(),
    }
    setIncidents((prev) => [incident, ...prev])
    return incident
  }

  const updateStatus = (ref, status) =>
    setIncidents((prev) => prev.map((i) => (i.ref === ref ? { ...i, status } : i)))

  const resetDemo = () => setIncidents(seedIncidents())

  return (
    <IncidentsContext.Provider value={{ incidents, addIncident, updateStatus, resetDemo }}>
      {children}
    </IncidentsContext.Provider>
  )
}

export function useIncidents() {
  const ctx = useContext(IncidentsContext)
  if (!ctx) throw new Error('useIncidents must be used inside IncidentsProvider')
  return ctx
}
