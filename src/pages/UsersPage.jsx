import { useState } from 'react'
import { Check, Minus, Trash2, UserPlus } from 'lucide-react'
import { useAuth } from '../auth/AuthContext.jsx'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { ROLES, ROLE_LABELS, PERMISSIONS } from '../auth/permissions.js'
import './Reports.css'
import './Auth.css'

export default function UsersPage() {
  const { user, accounts, addAccount, updateAccount, removeAccount, resetAccounts } = useAuth()
  const { responders } = useIncidents()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'RESIDENT' })
  const [msg, setMsg] = useState({ text: '', error: false })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const add = (e) => {
    e.preventDefault()
    const r = addAccount(form)
    if (r.ok) {
      setForm({ name: '', email: '', password: '', role: 'RESIDENT' })
      setMsg({ text: 'Account added.', error: false })
    } else {
      setMsg({ text: r.error, error: true })
    }
  }

  const remove = (a) => {
    if (!window.confirm(`Delete the account for ${a.name}?`)) return
    const r = removeAccount(a.id)
    if (!r.ok) setMsg({ text: r.error, error: true })
  }

  const adminCount = accounts.filter((a) => a.role === 'ADMIN').length

  return (
    <div className="stack">
      <section className="card">
        <h3 className="card__title">User accounts</h3>
        <div className="table-wrap">
          <table className="table u-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Responder profile</th><th></th></tr>
            </thead>
            <tbody>
              {accounts.map((a) => {
                const isSelf = a.id === user.id
                const lastAdmin = a.role === 'ADMIN' && adminCount === 1
                return (
                  <tr key={a.id}>
                    <td>{a.name}{isSelf && <small>You</small>}</td>
                    <td>{a.email}</td>
                    <td>
                      <select
                        value={a.role}
                        disabled={isSelf || lastAdmin}
                        onChange={(e) => updateAccount(a.id, { role: e.target.value })}
                        aria-label={`Role for ${a.name}`}
                      >
                        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                    </td>
                    <td>
                      {a.role === 'RESPONDER' ? (
                        <select
                          value={a.responderId ?? ''}
                          onChange={(e) => updateAccount(a.id, { responderId: e.target.value ? Number(e.target.value) : null })}
                          aria-label={`Responder profile for ${a.name}`}
                        >
                          <option value="">Not linked</option>
                          {responders.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      ) : '—'}
                    </td>
                    <td>
                      <button className="link-btn" disabled={isSelf || lastAdmin} onClick={() => remove(a)}>
                        <Trash2 size={15} style={{ verticalAlign: 'text-bottom' }} /> Delete
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="btn btn--sm btn--ghost" style={{ width: 'auto' }} onClick={() => window.confirm('Restore the 4 original demo accounts?') && resetAccounts()}>
            Restore demo accounts
          </button>
        </div>
      </section>

      <section className="card">
        <h3 className="card__title">Add an account</h3>
        <form className="add-form" onSubmit={add}>
          <input type="text" placeholder="Full name" value={form.name} onChange={set('name')} aria-label="Full name" />
          <input type="text" placeholder="Email" value={form.email} onChange={set('email')} aria-label="Email" />
          <input type="text" placeholder="Password" value={form.password} onChange={set('password')} aria-label="Password" />
          <select value={form.role} onChange={set('role')} aria-label="Role">
            {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          <button className="btn" type="submit"><UserPlus size={18} /> Add</button>
        </form>
        {msg.text && <p className={`note ${msg.error ? 'note--err' : ''}`}>{msg.text}</p>}
      </section>

      <section className="card">
        <h3 className="card__title">What each role can do</h3>
        <div className="table-wrap">
          <table className="table matrix">
            <thead>
              <tr><th>Permission</th>{ROLES.map((r) => <th key={r}>{ROLE_LABELS[r]}</th>)}</tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((p) => (
                <tr key={p.key}>
                  <td>{p.label}</td>
                  {ROLES.map((r) => (
                    <td key={r}>
                      {p.roles.includes(r) ? <Check size={18} className="yes" aria-label="Allowed" /> : <Minus size={18} className="no" aria-label="Not allowed" />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
