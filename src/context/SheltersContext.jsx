import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

// Evacuation centers come from the server (MySQL) and refresh every 8 seconds.
const POLL_MS = 8000
const SheltersContext = createContext(null)

// Keeps occupancy between 0 and the capacity (the server checks this too).
function normalize(s) {
  const capacity = Math.max(1, Math.round(Number(s.capacity) || 1))
  const occupancy = Math.min(Math.max(0, Math.round(Number(s.occupancy) || 0)), capacity)
  return { ...s, capacity, occupancy }
}

export function SheltersProvider({ children }) {
  const { user } = useAuth()
  const [shelters, setShelters] = useState([])
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setShelters(await api.get('/api/shelters'))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId) {
      setShelters([])
      return undefined
    }
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    return () => clearInterval(timer)
  }, [userId, refresh])

  const updateShelter = async (id, patch) => {
    // show the change immediately, then save it
    setShelters((p) => p.map((s) => (s.id === id ? normalize({ ...s, ...patch }) : s)))
    try {
      await api.put(`/api/shelters/${id}`, patch)
      setError('')
    } catch (err) {
      setError(err.message)
    }
    await refresh()
  }

  const addShelter = async (data) => {
    try {
      await api.post('/api/shelters', data)
      await refresh()
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  }

  const removeShelter = async (id) => {
    try {
      await api.del(`/api/shelters/${id}`)
      setError('')
    } catch (err) {
      setError(err.message)
    }
    await refresh()
  }

  return (
    <SheltersContext.Provider value={{ shelters, error, updateShelter, addShelter, removeShelter }}>
      {children}
    </SheltersContext.Provider>
  )
}

export function useShelters() {
  const ctx = useContext(SheltersContext)
  if (!ctx) throw new Error('useShelters must be used inside SheltersProvider')
  return ctx
}
