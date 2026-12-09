import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

// Incidents and responders now come from the server (MySQL). The server also runs the
// SIMULATED responder movement, and this page asks for fresh data every 2 seconds.
const POLL_MS = 2000
const IncidentsContext = createContext(null)

export function IncidentsProvider({ children }) {
  const { user } = useAuth()
  const [incidents, setIncidents] = useState([])
  const [responders, setResponders] = useState([])
  const [speed, setSpeed] = useState(1)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [i, r, s] = await Promise.all([
        api.get('/api/incidents'),
        api.get('/api/responders'),
        api.get('/api/simulation'),
      ])
      setIncidents(i)
      setResponders(r)
      setSpeed(s.speed)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId) {
      setIncidents([])
      setResponders([])
      return undefined
    }
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    return () => clearInterval(timer)
  }, [userId, refresh])

  // Runs an action, then reloads the data. Problems show in the red bar at the top.
  const act = async (fn) => {
    try {
      await fn()
      setError('')
    } catch (err) {
      setError(err.message)
    }
    await refresh()
  }

  const addIncident = async (data) => {
    const created = await api.post('/api/incidents', data) // errors are shown by the report form
    await refresh()
    return created
  }

  const verifyIncident = (ref) => act(() => api.post(`/api/incidents/${ref}/verify`))
  const assignResponder = (ref, responderId) => act(() => api.post(`/api/incidents/${ref}/assign`, { responderId }))
  const dispatchResponder = (ref) => act(() => api.post(`/api/incidents/${ref}/dispatch`))
  const markOnScene = (ref) => act(() => api.post(`/api/incidents/${ref}/on-scene`))
  const resolveIncident = (ref) => act(() => api.post(`/api/incidents/${ref}/resolve`))
  const setAvailability = (id, available) => act(() => api.patch(`/api/responders/${id}/availability`, { available }))
  const changeSpeed = (s) => act(() => api.put('/api/simulation', { speed: s }))
  const resetDemo = () => act(() => api.post('/api/admin/reset-demo'))

  return (
    <IncidentsContext.Provider
      value={{
        incidents, responders, speed, setSpeed: changeSpeed, error,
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
