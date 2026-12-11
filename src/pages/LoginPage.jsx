import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { ShieldCheck, LogIn } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import './Reports.css'
import './Auth.css'

const DEMO = [
  { role: 'Resident',  email: 'resident@bantay.demo',  note: 'Report hazards, view alerts, use the map' },
  { role: 'Responder', email: 'responder@bantay.demo', note: 'View assigned incidents, update response' },
  { role: 'Officer',   email: 'officer@bantay.demo',   note: 'Verify incidents, assign responders' },
  { role: 'Admin',     email: 'admin@bantay.demo',     note: 'Full access, manage users' },
]

export default function LoginPage() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) return <Navigate to={location.state?.from || '/'} replace />

  const submit = async (e) => {
    e.preventDefault()
    const r = await login(email, password)
    if (!r.ok) setError(r.error)
  }

  const demoLogin = async (demoEmail) => {
    const r = await login(demoEmail, 'demo123')
    if (!r.ok) setError(r.error)
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div className="login-brand">
          <ShieldCheck size={36} />
          <div>
            <strong>BantayBarangay</strong>
            <span>Disaster &amp; Emergency Response</span>
          </div>
        </div>

        <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pw">Password</label>
            <input id="pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <span className="err">{error}</span>}
          </div>
          <button className="btn" type="submit"><LogIn size={18} /> Sign in</button>
        </form>

        <div>
          <p className="note" style={{ marginTop: 0, marginBottom: 8 }}>
            Demo accounts. Tap one to sign in (password for all: demo123).
          </p>
          <div className="demo-list">
            {DEMO.map((d) => (
              <button key={d.email} className="demo-btn" onClick={() => demoLogin(d.email)}>
                <span><strong>{d.role}</strong><small>{d.note}</small></span>
              </button>
            ))}
          </div>
        </div>
        <p className="note" style={{ margin: 0 }}>Demo only. This sign-in is simulated in the browser and is not secure.</p>
      </div>
    </div>
  )
}
