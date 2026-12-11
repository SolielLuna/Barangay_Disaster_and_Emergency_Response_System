import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'

// The alert level and broadcasts come from the server (MySQL) and refresh every 5 seconds.
const POLL_MS = 5000
const AlertsContext = createContext(null)

const placeholder = () => ({ level: 'GREEN', note: '', issuedAt: new Date().toISOString(), issuedBy: '' })

export function AlertsProvider({ children }) {
  const { user } = useAuth()
  const [alert, setAlert] = useState(placeholder)
  const [broadcasts, setBroadcasts] = useState([])
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [a, b] = await Promise.all([api.get('/api/alert'), api.get('/api/broadcasts')])
      setAlert(a)
      setBroadcasts(b)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (!userId) return undefined
    refresh()
    const timer = setInterval(refresh, POLL_MS)
    return () => clearInterval(timer)
  }, [userId, refresh])

  // These throw on a server error so the page can show the message.
  // The second argument (who did it) is ignored: the server uses the signed-in user.
  const setAlertLevel = async ({ level, note }) => {
    await api.post('/api/alert', { level, note })
    await refresh()
  }

  const publishBroadcast = async ({ title, message, level }) => {
    const created = await api.post('/api/broadcasts', { title, message, level })
    await refresh()
    return created
  }

  const deleteBroadcast = async (id) => {
    await api.del(`/api/broadcasts/${id}`)
    await refresh()
  }

  return (
    <AlertsContext.Provider value={{ alert, broadcasts, error, setAlertLevel, publishBroadcast, deleteBroadcast }}>
      {children}
    </AlertsContext.Provider>
  )
}

export function useAlerts() {
  const ctx = useContext(AlertsContext)
  if (!ctx) throw new Error('useAlerts must be used inside AlertsProvider')
  return ctx
}
