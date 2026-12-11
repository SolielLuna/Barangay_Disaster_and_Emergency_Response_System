import { pool } from './db.js'
import { moveToward } from './util.js'

// SIMULATED responder movement (not real GPS). Once per second, every responder who is
// "En Route" moves toward the incident, and a responder with no job moves back to base.
// The new position is saved in the database, so everyone sees the same movement.
const BASE_SPEED = 15 // simulated meters per second at 1x
let speed = 1
let busy = false

export const getSpeed = () => speed
export const setSpeed = (s) => { speed = s }

async function markArrived(incidentId) {
  const [res] = await pool.query(
    `UPDATE incidents
     SET current_status_id = (SELECT status_id FROM incident_statuses WHERE name = 'On Scene'), updated_at = ?
     WHERE incident_id = ?
       AND current_status_id = (SELECT status_id FROM incident_statuses WHERE name = 'En Route')`,
    [new Date(), incidentId]
  )
  if (res.affectedRows) {
    await pool.query(
      `INSERT INTO incident_status_history (incident_id, status_id, changed_by, changed_at)
       SELECT ?, status_id, NULL, ? FROM incident_statuses WHERE name = 'On Scene'`,
      [incidentId, new Date()]
    )
  }
}

async function tick() {
  if (busy) return
  busy = true
  try {
    const [responders] = await pool.query(
      `SELECT responder_id AS id, last_latitude AS lat, last_longitude AS lng,
              home_latitude AS homeLat, home_longitude AS homeLng
       FROM responders`
    )
    const [active] = await pool.query(
      `SELECT i.incident_id AS incidentId, i.assigned_responder_id AS rid,
              i.latitude AS lat, i.longitude AS lng, s.name AS status
       FROM incidents i JOIN incident_statuses s ON s.status_id = i.current_status_id
       WHERE i.assigned_responder_id IS NOT NULL AND s.name <> 'Resolved'`
    )
    const jobByResponder = new Map(active.map((a) => [a.rid, a]))
    const step = BASE_SPEED * speed

    for (const r of responders) {
      const job = jobByResponder.get(r.id)
      let target = null
      if (job && job.status === 'En Route') target = { lat: job.lat, lng: job.lng }
      else if (!job && (r.lat !== r.homeLat || r.lng !== r.homeLng)) target = { lat: r.homeLat, lng: r.homeLng }
      if (!target) continue

      const next = moveToward({ lat: r.lat, lng: r.lng }, target, step)
      await pool.query(
        'UPDATE responders SET last_latitude = ?, last_longitude = ?, last_location_at = ? WHERE responder_id = ?',
        [next.lat, next.lng, new Date(), r.id]
      )
      if (next.arrived && job) await markArrived(job.incidentId)
    }
  } catch (err) {
    console.error('Simulation error:', err.message)
  } finally {
    busy = false
  }
}

export function startSimulation() {
  setInterval(tick, 1000)
}
