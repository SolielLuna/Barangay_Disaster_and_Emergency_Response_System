import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, Send, CircleCheck, X } from 'lucide-react'
import { useIncidents } from '../context/IncidentsContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { HAZARD_TYPES, URGENCY_LEVELS } from '../data/incidentsSeed.js'
import { MAP_CENTER } from '../data/mapData.js'
import './Reports.css'

const pinIcon = L.divIcon({
  className: '',
  html: '<div class="mk" style="background:#d62839">!</div>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo(target, 17)
  }, [target, map])
  return null
}

function ClickPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick([e.latlng.lat, e.latlng.lng]) })
  return null
}

// Shrinks the photo so it fits in browser storage.
function resizeImage(file, max = 800) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => {
      const img = new Image()
      img.onerror = reject
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

export default function ReportPage() {
  const { addIncident } = useIncidents()
  const { user } = useAuth()
  const [type, setType] = useState('')
  const [urgency, setUrgency] = useState('Medium')
  const [description, setDescription] = useState('')
  const [landmark, setLandmark] = useState('')
  const [pos, setPos] = useState(null)
  const [flyTarget, setFlyTarget] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [gpsMsg, setGpsMsg] = useState('')
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(null)

  // Real browser GPS (asks for permission).
  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg('Your browser does not support location. Tap the map instead.')
      return
    }
    setGpsMsg('Finding your location...')
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here = [p.coords.latitude, p.coords.longitude]
        setPos(here)
        setFlyTarget(here)
        setGpsMsg(`Location found (accuracy about ${Math.round(p.coords.accuracy)} m).`)
      },
      (err) =>
        setGpsMsg(
          err.code === 1
            ? 'Permission denied. Allow location in your browser, or tap the map.'
            : 'Could not get your location. Tap the map instead.'
        ),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const pickOnMap = (p) => {
    setPos(p)
    setGpsMsg('Location set from the map.')
  }

  const onPhoto = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setErrors((x) => ({ ...x, photo: 'Please choose an image file.' }))
      return
    }
    try {
      setPhoto(await resizeImage(file))
      setErrors((x) => ({ ...x, photo: undefined }))
    } catch {
      setErrors((x) => ({ ...x, photo: 'Could not read that image.' }))
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!type) found.type = 'Choose a hazard type.'
    if (!pos) found.pos = 'Set the location with GPS or by tapping the map.'
    if (description.trim().length < 10) found.description = 'Describe what happened (at least 10 characters).'
    setErrors(found)
    if (Object.keys(found).length) return

    try {
    const incident = await addIncident({
      type,
      urgency,
      description: description.trim(),
      lat: pos[0],
      lng: pos[1],
      photo,
      reportedBy: user.id,
      place: landmark.trim() || `Pinned location (${pos[0].toFixed(4)}, ${pos[1].toFixed(4)})`,
    })
    setSubmitted(incident)
    } catch (err) {
      setErrors({ submit: err.message })
    }
  }

  const reset = () => {
    setType(''); setUrgency('Medium'); setDescription(''); setLandmark('')
    setPos(null); setFlyTarget(null); setPhoto(null); setGpsMsg(''); setErrors({}); setSubmitted(null)
  }

  if (submitted) {
    return (
      <div className="card success">
        <CircleCheck size={48} />
        <h1>Report submitted</h1>
        <p>Your reference number</p>
        <div className="ref-big">{submitted.ref}</div>
        <p>Status: <span className="status status--reported">Reported</span></p>
        <p className="note">Save this number to follow your report. Officers will review it.</p>
        <div className="row">
          <Link to={`/map?focus=${submitted.ref}`} className="btn">View on map</Link>
          <Link to="/incidents" className="btn btn--ghost">See all incidents</Link>
          <button className="btn btn--ghost" onClick={reset}>Report another</button>
        </div>
      </div>
    )
  }

  return (
    <form className="form-layout" onSubmit={submit} noValidate>
      <section className="card">
        <h3 className="card__title">What is happening?</h3>

        <div className="field">
          <span className="label">Hazard type</span>
          <div className="chips">
            {HAZARD_TYPES.map((t) => (
              <button type="button" key={t} className={`chip ${type === t ? 'chip--on' : ''}`} onClick={() => setType(t)}>
                {t}
              </button>
            ))}
          </div>
          {errors.type && <span className="err">{errors.type}</span>}
        </div>

        <div className="field">
          <span className="label">Urgency</span>
          <div className="chips">
            {URGENCY_LEVELS.map((u) => (
              <button type="button" key={u} className={`chip chip--urg-${u} ${urgency === u ? 'chip--on' : ''}`} onClick={() => setUrgency(u)}>
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="desc">Description</label>
          <textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What do you see? How many people are affected?" />
          {errors.description && <span className="err">{errors.description}</span>}
        </div>

        <div className="field">
          <label htmlFor="photo">Photo (optional)</label>
          <input id="photo" type="file" accept="image/*" onChange={onPhoto} />
          {errors.photo && <span className="err">{errors.photo}</span>}
          {photo && (
            <div>
              <img src={photo} alt="Incident preview" className="photo-preview" />
              <div>
                <button type="button" className="btn btn--sm btn--ghost" style={{ width: 'auto', marginTop: 8 }} onClick={() => setPhoto(null)}>
                  <X size={16} /> Remove photo
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="card">
        <h3 className="card__title">Where is it?</h3>
        <div className="row" style={{ marginBottom: 12 }}>
          <button type="button" className="btn btn--sm" style={{ width: 'auto' }} onClick={useGps}>
            <LocateFixed size={16} /> Use my GPS location
          </button>
          <span className="note" style={{ margin: 0 }}>or tap the map to place the pin</span>
        </div>

        <div className="pick-map">
          <MapContainer center={MAP_CENTER} zoom={15} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickPicker onPick={pickOnMap} />
            <FlyTo target={flyTarget} />
            {pos && <Marker position={pos} icon={pinIcon} />}
          </MapContainer>
        </div>
        {gpsMsg && <p className="note">{gpsMsg}</p>}
        {pos && <p className="note">Pin at {pos[0].toFixed(5)}, {pos[1].toFixed(5)}</p>}
        {errors.pos && <p className="note note--err">{errors.pos}</p>}

        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="landmark">Landmark or address (optional)</label>
          <input id="landmark" type="text" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="Example: beside the covered court" />
        </div>

        {errors.submit && <p className="note note--err">{errors.submit}</p>}
        <button type="submit" className="btn btn--danger">
          <Send size={18} /> Submit report
        </button>
        <p className="note">In an emergency, call the barangay hotline first. This demo does not alert anyone.</p>
      </section>
    </form>
  )
}
