import { createContext, useContext, useEffect, useState } from 'react'
import { ROLES } from './permissions.js'

// FRONTEND ROLE SIMULATION ONLY.
// Accounts and the signed-in session live in this browser's localStorage, and passwords are
// stored as plain text. Anyone can read or edit them with browser tools. This is for the
// demo; real security needs a backend with hashed passwords and server-side permission checks.
const ACC_KEY = 'bb_accounts_v1'
const SESSION_KEY = 'bb_session_v1'

export const seedAccounts = () => [
  { id: 'u-admin',     name: 'Alex Admin',      email: 'admin@bantay.demo',     password: 'demo123', role: 'ADMIN',     responderId: null },
  { id: 'u-officer',   name: 'Olivia Officer',  email: 'officer@bantay.demo',   password: 'demo123', role: 'OFFICER',   responderId: null },
  { id: 'u-responder', name: 'Rico Responder',  email: 'responder@bantay.demo', password: 'demo123', role: 'RESPONDER', responderId: 1 },
  { id: 'u-resident',  name: 'Rosa Resident',   email: 'resident@bantay.demo',  password: 'demo123', role: 'RESIDENT',  responderId: null },
]

const AuthContext = createContext(null)

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACC_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* use demo accounts */ }
  return seedAccounts()
}

export function AuthProvider({ children }) {
  const [accounts, setAccounts] = useState(loadAccounts)
  const [sessionId, setSessionId] = useState(() => {
    try { return localStorage.getItem(SESSION_KEY) } catch { return null }
  })

  useEffect(() => {
    try { localStorage.setItem(ACC_KEY, JSON.stringify(accounts)) } catch { /* ignore */ }
  }, [accounts])

  useEffect(() => {
    try {
      if (sessionId) localStorage.setItem(SESSION_KEY, sessionId)
      else localStorage.removeItem(SESSION_KEY)
    } catch { /* ignore */ }
  }, [sessionId])

  const user = accounts.find((a) => a.id === sessionId) || null

  const login = (email, password) => {
    const found = accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password)
    if (!found) return { ok: false, error: 'Wrong email or password.' }
    setSessionId(found.id)
    return { ok: true }
  }

  const logout = () => setSessionId(null)

  const addAccount = ({ name, email, password, role }) => {
    if (!name.trim() || !email.trim() || !password) return { ok: false, error: 'Fill in name, email, and password.' }
    if (!email.includes('@')) return { ok: false, error: 'Enter a valid email address.' }
    if (!ROLES.includes(role)) return { ok: false, error: 'Choose a role.' }
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      return { ok: false, error: 'That email is already used.' }
    }
    setAccounts((p) => [...p, { id: `u-${Date.now()}`, name: name.trim(), email: email.trim(), password, role, responderId: null }])
    return { ok: true }
  }

  const updateAccount = (id, patch) => setAccounts((p) => p.map((a) => (a.id === id ? { ...a, ...patch } : a)))

  const removeAccount = (id) => {
    if (id === sessionId) return { ok: false, error: 'You cannot delete your own account.' }
    setAccounts((p) => p.filter((a) => a.id !== id))
    return { ok: true }
  }

  const resetAccounts = () => setAccounts(seedAccounts())

  return (
    <AuthContext.Provider value={{ user, accounts, login, logout, addAccount, updateAccount, removeAccount, resetAccounts }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
