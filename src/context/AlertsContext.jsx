import { createContext, useContext, useEffect, useState } from 'react'

// The alert level and broadcasts live in React state and this browser's localStorage.
// Demo only: there is no server and nobody else receives these alerts or broadcasts.
const ALERT_KEY = 'bb_alert_v1'
const BC_KEY = 'bb_broadcasts_v1'

const ago = (min) => new Date(Date.now() - min * 60000).toISOString()

const seedAlert = () => ({
  level: 'ORANGE',
  note: 'Heavy rainfall expected. Low-lying areas along the creek may flood.',
  issuedAt: ago(90),
  issuedBy: 'Barangay Disaster Office (demo)',
})

const seedBroadcasts = () => [
  { id: 'b3', level: 'ORANGE', title: 'Prepare for possible evacuation', createdAt: ago(90), author: 'Barangay Disaster Office (demo)',
    message: 'Residents near the creek should prepare go-bags and know their evacuation center.' },
  { id: 'b2', level: 'YELLOW', title: 'Rainfall advisory', createdAt: ago(1500), author: 'Barangay Disaster Office (demo)',
    message: 'Moderate to heavy rain expected tonight. Avoid unnecessary travel.' },
  { id: 'b1', level: 'GREEN', title: 'Evacuation drill completed', createdAt: ago(14000), author: 'Barangay Disaster Office (demo)',
    message: 'Thank you to everyone who joined the quarterly drill.' },
]

const AlertsContext = createContext(null)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch { /* use demo data */ }
  return fallback()
}

export function AlertsProvider({ children }) {
  const [alert, setAlert] = useState(() => load(ALERT_KEY, seedAlert))
  const [broadcasts, setBroadcasts] = useState(() => load(BC_KEY, seedBroadcasts))

  useEffect(() => {
    try { localStorage.setItem(ALERT_KEY, JSON.stringify(alert)) } catch { /* ignore */ }
  }, [alert])

  useEffect(() => {
    try { localStorage.setItem(BC_KEY, JSON.stringify(broadcasts)) } catch { /* ignore */ }
  }, [broadcasts])

  const setAlertLevel = ({ level, note }, by) =>
    setAlert({ level, note, issuedAt: new Date().toISOString(), issuedBy: by })

  const publishBroadcast = ({ title, message, level }, by) => {
    const b = { id: `b-${Date.now()}`, level, title, message, createdAt: new Date().toISOString(), author: by }
    setBroadcasts((p) => [b, ...p])
    return b
  }

  const deleteBroadcast = (id) => setBroadcasts((p) => p.filter((b) => b.id !== id))

  const resetAlerts = () => {
    setAlert(seedAlert())
    setBroadcasts(seedBroadcasts())
  }

  return (
    <AlertsContext.Provider value={{ alert, broadcasts, setAlertLevel, publishBroadcast, deleteBroadcast, resetAlerts }}>
      {children}
    </AlertsContext.Provider>
  )
}

export function useAlerts() {
  const ctx = useContext(AlertsContext)
  if (!ctx) throw new Error('useAlerts must be used inside AlertsProvider')
  return ctx
}
