import { createContext, useContext, useEffect, useState } from 'react'
import { shelters as seedShelters } from '../data/mockData.js'

// Evacuation centers live in React state and this browser's localStorage (demo only).
const KEY = 'bb_shelters_v1'
const SheltersContext = createContext(null)

const seed = () => seedShelters.map((s) => ({ ...s }))

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* use demo data */ }
  return seed()
}

// Keeps occupancy between 0 and the capacity.
function normalize(s) {
  const capacity = Math.max(1, Math.round(Number(s.capacity) || 1))
  const occupancy = Math.min(Math.max(0, Math.round(Number(s.occupancy) || 0)), capacity)
  return { ...s, capacity, occupancy }
}

export function SheltersProvider({ children }) {
  const [shelters, setShelters] = useState(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(shelters)) } catch { /* ignore */ }
  }, [shelters])

  const updateShelter = (id, patch) =>
    setShelters((p) => p.map((s) => (s.id === id ? normalize({ ...s, ...patch }) : s)))

  const addShelter = ({ name, address, capacity, lat, lng }) =>
    setShelters((p) => [
      ...p,
      normalize({ id: p.reduce((m, s) => Math.max(m, s.id), 0) + 1, name, address, capacity, occupancy: 0, lat, lng }),
    ])

  const removeShelter = (id) => setShelters((p) => p.filter((s) => s.id !== id))
  const resetShelters = () => setShelters(seed())

  return (
    <SheltersContext.Provider value={{ shelters, updateShelter, addShelter, removeShelter, resetShelters }}>
      {children}
    </SheltersContext.Provider>
  )
}

export function useShelters() {
  const ctx = useContext(SheltersContext)
  if (!ctx) throw new Error('useShelters must be used inside SheltersProvider')
  return ctx
}
