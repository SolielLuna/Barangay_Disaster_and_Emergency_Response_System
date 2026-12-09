import { useState, useEffect } from 'react'
import { Megaphone, Send, Trash2 } from 'lucide-react'
import AlertBanner from '../components/AlertBanner.jsx'
import { ALERT_LEVELS } from '../data/mockData.js'
import { useAlerts } from '../context/AlertsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can, ROLE_LABELS } from '../auth/permissions.js'
import { formatDate } from '../utils/time.js'
import './Reports.css'
import './Alerts.css'

const LEVEL_KEYS = Object.keys(ALERT_LEVELS)

export default function AlertsPage() {
  const { user } = useAuth()
  const { alert, broadcasts, setAlertLevel, publishBroadcast, deleteBroadcast } = useAlerts()
  const canUpdate = can(user.role, 'updateAlerts')
  const canPublish = can(user.role, 'publishBroadcast')
  const canDelete = can(user.role, 'manageBroadcasts')
  const by = `${user.name} (${ROLE_LABELS[user.role]})`

  const [pickLevel, setPickLevel] = useState(alert.level)
  const [note, setNote] = useState(alert.note)
  const [alsoPost, setAlsoPost] = useState(true)
  const [levelMsg, setLevelMsg] = useState({ text: '', error: false })

  // When the saved alert loads or changes, show it in the form.
  useEffect(() => {
    setPickLevel(alert.level)
    setNote(alert.note)
    setForm((f) => ({ ...f, level: alert.level }))
  }, [alert.issuedAt]) // eslint-disable-line react-hooks/exhaustive-deps

  const [form, setForm] = useState({ title: '', message: '', level: alert.level })
  const [bcMsg, setBcMsg] = useState({ text: '', error: false })

  const updateLevel = async () => {
    const levelChanged = pickLevel !== alert.level
    if (!levelChanged && note.trim() === alert.note) {
      setLevelMsg({ text: 'Nothing has changed yet.', error: true })
      return
    }
    if (levelChanged && (pickLevel === 'ORANGE' || pickLevel === 'RED')) {
      const ok = window.confirm(`Change the alert level to ${pickLevel}? Every resident dashboard will show it (demo).`)
      if (!ok) return
    }
    try {
    await setAlertLevel({ level: pickLevel, note: note.trim() }, by)
    if (levelChanged && alsoPost && canPublish) {
      const info = ALERT_LEVELS[pickLevel]
      await publishBroadcast(
        {
          title: `Alert level changed to ${pickLevel}`,
          message: note.trim() ? `${note.trim()} ${info.action}` : info.action,
          level: pickLevel,
        },
        by
      )
    }
    setLevelMsg({ text: 'Alert level updated.', error: false })
    } catch (err) {
      setLevelMsg({ text: err.message, error: true })
    }
  }

  const publish = async (e) => {
    e.preventDefault()
    if (form.title.trim().length < 3) return setBcMsg({ text: 'Enter a title (at least 3 characters).', error: true })
    if (form.message.trim().length < 10) return setBcMsg({ text: 'Write a message (at least 10 characters).', error: true })
    try {
      await publishBroadcast({ title: form.title.trim(), message: form.message.trim(), level: form.level }, by)
      setForm({ title: '', message: '', level: alert.level })
      setBcMsg({ text: 'Broadcast published.', error: false })
    } catch (err) {
      setBcMsg({ text: err.message, error: true })
    }
  }

  const remove = async (b) => {
    if (!window.confirm(`Delete the broadcast "${b.title}"?`)) return
    try {
      await deleteBroadcast(b.id)
    } catch (err) {
      setBcMsg({ text: err.message, error: true })
    }
  }

  return (
    <div className="stack">
      <AlertBanner />

      {(canUpdate || canPublish) && (
        <div className="grid-2">
          {canUpdate && (
            <section className="card">
              <h3 className="card__title">Set alert level</h3>
              <div className="level-pick">
                {LEVEL_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`lvl ${pickLevel === k ? 'lvl--on' : ''}`}
                    style={{ borderLeftColor: ALERT_LEVELS[k].color }}
                    onClick={() => setPickLevel(k)}
                    aria-pressed={pickLevel === k}
                  >
                    <strong>{k}</strong>
                    <small>{ALERT_LEVELS[k].title}</small>
                  </button>
                ))}
              </div>
              <div className="field">
                <label htmlFor="alert-note">Note shown with the alert</label>
                <textarea id="alert-note" value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 80 }} />
              </div>
              {canPublish && (
                <label className="check-row">
                  <input type="checkbox" checked={alsoPost} onChange={(e) => setAlsoPost(e.target.checked)} />
                  Also publish a broadcast when the level changes
                </label>
              )}
              <button className="btn" onClick={updateLevel}><Megaphone size={18} /> Update alert level</button>
              {levelMsg.text && <p className={`note ${levelMsg.error ? 'note--err' : ''}`}>{levelMsg.text}</p>}
            </section>
          )}

          {canPublish && (
            <section className="card">
              <h3 className="card__title">New broadcast</h3>
              <form onSubmit={publish} noValidate>
                <div className="field">
                  <label htmlFor="bc-title">Title</label>
                  <input id="bc-title" type="text" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="bc-msg">Message</label>
                  <textarea id="bc-msg" value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} />
                </div>
                <div className="field">
                  <label htmlFor="bc-level">Alert level</label>
                  <select id="bc-level" value={form.level} onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}>
                    {LEVEL_KEYS.map((k) => <option key={k} value={k}>{k}: {ALERT_LEVELS[k].title}</option>)}
                  </select>
                </div>
                <button className="btn" type="submit"><Send size={18} /> Publish broadcast</button>
                {bcMsg.text && <p className={`note ${bcMsg.error ? 'note--err' : ''}`}>{bcMsg.text}</p>}
              </form>
            </section>
          )}
        </div>
      )}

      <section className="card">
        <h3 className="card__title">Emergency announcements</h3>
        {broadcasts.length === 0 ? (
          <p className="note" style={{ marginTop: 0 }}>No announcements yet.</p>
        ) : (
          <ul className="news">
            {broadcasts.map((b) => (
              <li key={b.id} style={{ borderLeftColor: ALERT_LEVELS[b.level].color }}>
                <div className="news__head">
                  <strong>{b.title}</strong>
                  <span className="news__level" style={{ color: ALERT_LEVELS[b.level].color }}>{b.level}</span>
                </div>
                <p>{b.message}</p>
                <div className="bc-meta">
                  {formatDate(b.createdAt)} · {b.author}
                  {canDelete && (
                    <button className="bc-del" onClick={() => remove(b)}>
                      <Trash2 size={13} style={{ verticalAlign: 'text-bottom' }} /> Delete
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h3 className="card__title">What the alert levels mean</h3>
        <ul className="news">
          {LEVEL_KEYS.map((k) => (
            <li key={k} style={{ borderLeftColor: ALERT_LEVELS[k].color }}>
              <strong style={{ color: ALERT_LEVELS[k].color }}>{k}</strong> · {ALERT_LEVELS[k].title}
              <p>{ALERT_LEVELS[k].action}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
