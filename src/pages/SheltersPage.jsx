import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { shelterStatus } from '../data/mockData.js'
import { MAP_CENTER } from '../data/mapData.js'
import { useShelters } from '../context/SheltersContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { can } from '../auth/permissions.js'
import './Reports.css'
import './Shelters.css'

// Number box that saves when you leave it or press Enter (so you can type freely).
function NumberBox({ value, onCommit, label, min = 0 }) {
  return (
    <input
      key={value}
      type="number"
      min={min}
      defaultValue={value}
      aria-label={label}
      onBlur={(e) => onCommit(Number(e.target.value))}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

export default function SheltersPage() {
  const { user } = useAuth()
  const canManage = can(user.role, 'manageShelters')
  const { shelters, updateShelter, addShelter, removeShelter } = useShelters()
  const [form, setForm] = useState({ name: '', address: '', capacity: '100', lat: String(MAP_CENTER[0]), lng: String(MAP_CENTER[1]) })
  const [msg, setMsg] = useState({ text: '', error: false })

  const totalCap = shelters.reduce((n, s) => n + s.capacity, 0)
  const totalOcc = shelters.reduce((n, s) => n + s.occupancy, 0)
  const crowded = shelters.filter((s) => shelterStatus(s).label !== 'Available').length

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const add = async (e) => {
    e.preventDefault()
    const capacity = Number(form.capacity)
    const lat = Number(form.lat)
    const lng = Number(form.lng)
    if (!form.name.trim()) return setMsg({ text: 'Enter a name.', error: true })
    if (!(capacity >= 1)) return setMsg({ text: 'Capacity must be at least 1.', error: true })
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return setMsg({ text: 'Enter valid latitude and longitude numbers.', error: true })
    }
    const r = await addShelter({ name: form.name.trim(), address: form.address.trim() || 'Address not set', capacity, lat, lng })
    if (!r.ok) return setMsg({ text: r.error, error: true })
    setForm((f) => ({ ...f, name: '', address: '', capacity: '100' }))
    setMsg({ text: 'Evacuation center added. It now shows on the map.', error: false })
  }

  const remove = (s) => {
    if (window.confirm(`Remove "${s.name}"? It will disappear from the map.`)) removeShelter(s.id)
  }

  return (
    <div className="stack">
      {!canManage && (
        <p className="note" style={{ margin: 0 }}>You can monitor evacuation centers. Only Admins can edit them.</p>
      )}

      <div className="sum-grid">
        <div className="card"><div className="stat__value">{shelters.length}</div><div className="stat__label">Evacuation centers</div></div>
        <div className="card"><div className="stat__value">{totalOcc} / {totalCap}</div><div className="stat__label">People sheltered / total capacity</div></div>
        <div className="card"><div className="stat__value">{Math.max(0, totalCap - totalOcc)}</div><div className="stat__label">Spaces still available</div></div>
        <div className="card"><div className="stat__value">{crowded}</div><div className="stat__label">Nearly full or full</div></div>
      </div>

      <div className="shelter-grid">
        {shelters.map((s) => {
          const st = shelterStatus(s)
          return (
            <section className="card shelter-card" key={s.id}>
              <div className="shelters__row">
                <h4>{s.name}</h4>
                <span className={`badge badge--${st.tone}`}>{st.label}</span>
              </div>
              <small>{s.address}</small>
              <div className="bar"><div className={`bar__fill bar__fill--${st.tone}`} style={{ width: `${st.pct}%` }} /></div>
              <small>{s.occupancy} of {s.capacity} occupied ({st.pct}%) · {s.capacity - s.occupancy} spaces left</small>

              {canManage && (
                <>
                  <div className="stepper">
                    {[-10, -1, 1, 10].map((d) => (
                      <button key={d} type="button" onClick={() => updateShelter(s.id, { occupancy: s.occupancy + d })}>
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                    <NumberBox value={s.occupancy} label={`Occupancy of ${s.name}`} onCommit={(n) => updateShelter(s.id, { occupancy: n })} />
                  </div>
                  <details>
                    <summary>Edit details</summary>
                    <div className="edit-box">
                      <label>Name<input key={s.name} type="text" defaultValue={s.name} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== s.name && updateShelter(s.id, { name: e.target.value.trim() })} /></label>
                      <label>Address<input key={s.address} type="text" defaultValue={s.address} onBlur={(e) => e.target.value.trim() !== s.address && updateShelter(s.id, { address: e.target.value.trim() })} /></label>
                      <label>Capacity<NumberBox value={s.capacity} min={1} label={`Capacity of ${s.name}`} onCommit={(n) => updateShelter(s.id, { capacity: n })} /></label>
                      <button type="button" className="link-btn" style={{ alignSelf: 'flex-start' }} onClick={() => remove(s)}>
                        <Trash2 size={15} style={{ verticalAlign: 'text-bottom' }} /> Remove center
                      </button>
                    </div>
                  </details>
                </>
              )}
            </section>
          )
        })}
      </div>

      {canManage && (
        <section className="card">
          <h3 className="card__title">Add an evacuation center</h3>
          <form className="add-shelter" onSubmit={add}>
            <input type="text" placeholder="Name" value={form.name} onChange={set('name')} aria-label="Name" />
            <input type="text" placeholder="Address" value={form.address} onChange={set('address')} aria-label="Address" />
            <input type="number" min="1" placeholder="Capacity" value={form.capacity} onChange={set('capacity')} aria-label="Capacity" />
            <input type="text" placeholder="Latitude" value={form.lat} onChange={set('lat')} aria-label="Latitude" />
            <input type="text" placeholder="Longitude" value={form.lng} onChange={set('lng')} aria-label="Longitude" />
            <button className="btn" type="submit"><Plus size={18} /> Add</button>
          </form>
          {msg.text && <p className={`note ${msg.error ? 'note--err' : ''}`}>{msg.text}</p>}
          <p className="note">Tip: on openstreetmap.org, right-click a place and choose "Show address" to read its coordinates.</p>
        </section>
      )}
    </div>
  )
}
