import { useState, useEffect } from 'react'
import { PhoneCall, Copy, Phone, Users, ShieldAlert, Flame, HeartPulse } from 'lucide-react'
import { api } from '../api.js'
import './Reports.css'
import './Alerts.css'

const icons = { Phone, Users, ShieldAlert, Flame, HeartPulse }

export default function ContactsPage() {
  const [copied, setCopied] = useState('')
  const [groups, setGroups] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/api/contacts').then(setGroups).catch((err) => setError(err.message))
  }, [])

  const copy = async (phone) => {
    try {
      await navigator.clipboard.writeText(phone)
      setCopied(phone)
      setTimeout(() => setCopied(''), 1500)
    } catch {
      setCopied('')
    }
  }

  return (
    <div className="stack">
      <div className="demo-banner">
        <strong>Demonstration data.</strong> These names and numbers are made up and will not connect.
        Replace them with your barangay's real contacts in the <code>emergency_contacts</code> table of the database.
      </div>

      {error && <p className="note note--err">{error}</p>}

      {groups.map((g) => {
        const Icon = icons[g.icon]
        return (
          <section className="card contact-group" key={g.title}>
            <h3><Icon size={20} /> {g.title}</h3>
            <div className="contact-grid">
              {g.items.map((c) => (
                <article key={c.name} className={`contact ${c.hotline ? 'contact--hotline' : ''}`}>
                  <span className="demo-tag">DEMO DATA</span>
                  <h4>{c.name}</h4>
                  <small>{c.role}</small>
                  <div className="num">{c.phone}</div>
                  <div className="row">
                    <a className="btn btn--sm" style={{ width: 'auto' }} href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}>
                      <PhoneCall size={16} /> Call
                    </a>
                    <button className="btn btn--sm btn--ghost" style={{ width: 'auto' }} onClick={() => copy(c.phone)}>
                      <Copy size={16} /> {copied === c.phone ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
