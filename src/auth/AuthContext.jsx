import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken, setUnauthorizedHandler } from '../api.js'
import { can } from './permissions.js'

// Sign-in is checked by the server (passwords are hashed in MySQL, and the server
// confirms every action). The signed-in user comes from /api/auth/me.
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())
  const [accounts, setAccounts] = useState([])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null)
      setUser(null)
    })
  }, [])

  // On page load, check whether the saved token is still valid.
  useEffect(() => {
    if (!getToken()) return
    api.get('/api/auth/me')
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false))
  }, [])

  const loadAccounts = useCallback(async () => {
    try {
      setAccounts(await api.get('/api/users'))
    } catch { /* the page shows other errors */ }
  }, [])

  // Admins load the account list for the Users page.
  useEffect(() => {
    if (user && can(user.role, 'manageUsers')) loadAccounts()
    else setAccounts([])
  }, [user, loadAccounts])

  const login = async (email, password) => {
    try {
      const data = await api.post('/api/auth/login', { email, password })
      setToken(data.token)
      setUser(data.user)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  const run = async (fn) => {
    try {
      await fn()
      await loadAccounts()
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  }

  const addAccount = (form) => run(() => api.post('/api/users', form))
  const updateAccount = (id, patch) => run(() => api.patch(`/api/users/${id}`, patch))
  const removeAccount = (id) => run(() => api.del(`/api/users/${id}`))

  return (
    <AuthContext.Provider value={{ user, loading, accounts, login, logout, addAccount, updateAccount, removeAccount }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
