import { Router } from 'express'
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { pool } from '../db.js'
import { authRequired, requirePerm, can } from '../auth.js'
import { asyncHandler, HttpError, UPLOAD_DIR } from '../util.js'
import { getSpeed, setSpeed } from '../simulation.js'

const router = Router()

const BASE_SELECT = `
  SELECT i.incident_id AS id, i.reference_no AS ref, i.reported_by AS reportedBy, ht.name AS type,
         i.description, i.urgency, i.latitude AS lat, i.longitude AS lng, i.location_note AS place,
         i.photo_path AS photoPath, st.name AS status, i.assigned_responder_id AS responderId,
         i.created_at AS createdAt
  FROM incidents i
  JOIN hazard_types ht ON ht.hazard_type_id = i.hazard_type_id
  JOIN incident_statuses st ON st.status_id = i.current_status_id`

// BR-11: which incidents this user may see.
function visibility(user) {
  if (can(user.role, 'viewAllIncidents')) return { sql: '', params: [] }
  if (can(user.role, 'viewAssignedIncidents')) return { sql: ' WHERE i.assigned_responder_id = ?', params: [user.responderId ?? -1] }
  return { sql: ' WHERE i.reported_by = ?', params: [user.id] }
}

// Turns database rows into the shape the React app expects.
async function toIncidents(rows, req) {
  if (!rows.length) return []
  const [hist] = await pool.query(
    `SELECT h.incident_id AS incidentId, s.name AS status, h.changed_at AS at
     FROM incident_status_history h JOIN incident_statuses s ON s.status_id = h.status_id
     WHERE h.incident_id IN (?) ORDER BY h.changed_at, h.history_id`,
    [rows.map((r) => r.id)]
  )
  const origin = `${req.protocol}://${req.get('host')}`
  return rows.map((r) => ({
    ref: r.ref,
    type: r.type,
    urgency: r.urgency,
    status: r.status,
    place: r.place || '',
    description: r.description,
    lat: r.lat,
    lng: r.lng,
    photo: r.photoPath ? `${origin}/${r.photoPath}` : null,
    reportedBy: r.reportedBy,
    responderId: r.responderId,
    createdAt: r.createdAt,
    history: hist.filter((h) => h.incidentId === r.id).map((h) => ({ status: h.status, at: h.at })),
  }))
}

// BR-08: photos are saved as files; the database keeps only the path (BR-33).
function savePhoto(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '')
  if (!m) throw new HttpError(400, 'The photo must be a JPEG, PNG, or WebP image.')
  const buf = Buffer.from(m[2], 'base64')
  if (buf.length > 3 * 1024 * 1024) throw new HttpError(400, 'The photo is too large (3 MB maximum).')
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf)
  return `uploads/${name}`
}

const statusIds = new Map()
async function getStatusId(name, conn = pool) {
  if (!statusIds.has(name)) {
    const [rows] = await conn.query('SELECT status_id FROM incident_statuses WHERE name = ?', [name])
    statusIds.set(name, rows[0].status_id)
  }
  return statusIds.get(name)
}

// ---------- reading ----------
router.get('/incidents', authRequired, asyncHandler(async (req, res) => {
  const v = visibility(req.user)
  const [rows] = await pool.query(`${BASE_SELECT}${v.sql} ORDER BY i.created_at DESC, i.incident_id DESC`, v.params)
  res.json(await toIncidents(rows, req))
}))

// ---------- BR-06 to 10: submitting a report ----------
router.post('/incidents', authRequired, requirePerm('submitReport'), asyncHandler(async (req, res) => {
  const { type, urgency = 'Medium', description, lat, lng, place, photo } = req.body || {}
  const [ht] = await pool.query('SELECT hazard_type_id FROM hazard_types WHERE name = ?', [type])
  if (!ht[0]) throw new HttpError(400, 'Choose a hazard type.')
  if (!['Low', 'Medium', 'High', 'Critical'].includes(urgency)) throw new HttpError(400, 'Choose an urgency level.')
  if (typeof description !== 'string' || description.trim().length < 10) {
    throw new HttpError(400, 'Describe what happened (at least 10 characters).')
  }
  const la = Number(lat)
  const lo = Number(lng)
  if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) {
    throw new HttpError(400, 'Set the location with GPS or by tapping the map.')
  }
  const photoPath = photo ? savePhoto(photo) : null
  const now = new Date()
  const reportedId = await getStatusId('Reported')

  const conn = await pool.getConnection()
  let ref
  try {
    await conn.beginTransaction()
    const [r] = await conn.query(
      `INSERT INTO incidents (reported_by, hazard_type_id, description, urgency, latitude, longitude,
         location_note, photo_path, current_status_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, ht[0].hazard_type_id, description.trim(), urgency, la, lo,
       String(place || '').trim().slice(0, 150) || null, photoPath, reportedId, now, now]
    )
    ref = `BB-${now.getFullYear()}-${String(r.insertId).padStart(4, '0')}`
    await conn.query('UPDATE incidents SET reference_no = ? WHERE incident_id = ?', [ref, r.insertId])
    await conn.query(
      'INSERT INTO incident_status_history (incident_id, status_id, changed_by, changed_at) VALUES (?, ?, ?, ?)',
      [r.insertId, reportedId, req.user.id, now]
    )
    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
  const [rows] = await pool.query(`${BASE_SELECT} WHERE i.reference_no = ?`, [ref])
  res.status(201).json((await toIncidents(rows, req))[0])
}))

// ---------- BR-12 to 17: moving an incident through its statuses ----------
async function loadForUpdate(conn, ref) {
  const [rows] = await conn.query(
    `SELECT i.incident_id AS id, i.assigned_responder_id AS responderId, i.latitude AS lat, i.longitude AS lng, st.name AS status
     FROM incidents i JOIN incident_statuses st ON st.status_id = i.current_status_id
     WHERE i.reference_no = ? FOR UPDATE`,
    [ref]
  )
  if (!rows[0]) throw new HttpError(404, 'Incident not found.')
  return rows[0]
}

async function setStatus(conn, incident, to, userId) {
  const statusId = await getStatusId(to, conn)
  const now = new Date()
  await conn.query('UPDATE incidents SET current_status_id = ?, updated_at = ? WHERE incident_id = ?', [statusId, now, incident.id])
  await conn.query(
    'INSERT INTO incident_status_history (incident_id, status_id, changed_by, changed_at) VALUES (?, ?, ?, ?)',
    [incident.id, statusId, userId, now]
  )
}

// A Responder may only act on their own assigned incident.
function assertMayAct(user, incident) {
  if (can(user.role, 'viewAllIncidents')) return
  if (user.responderId && user.responderId === incident.responderId) return
  throw new HttpError(403, 'This incident is not assigned to you.')
}

function transitionRoute(path_, perm, handler) {
  router.post(path_, authRequired, requirePerm(perm), asyncHandler(async (req, res) => {
    const conn = await pool.getConnection()
    try {
      await conn.beginTransaction()
      const incident = await loadForUpdate(conn, req.params.ref)
      await handler(conn, req, incident)
      await conn.commit()
    } catch (err) {
      await conn.rollback()
      throw err
    } finally {
      conn.release()
    }
    res.json({ ok: true })
  }))
}

// BR-13: Reported -> Verified
transitionRoute('/incidents/:ref/verify', 'verifyIncident', async (conn, req, inc) => {
  if (inc.status !== 'Reported') throw new HttpError(409, 'Only a Reported incident can be verified.')
  await setStatus(conn, inc, 'Verified', req.user.id)
})

// BR-14, 16, 17: Verified -> Assigned (the responder becomes busy)
transitionRoute('/incidents/:ref/assign', 'assignResponder', async (conn, req, inc) => {
  if (inc.status !== 'Verified') throw new HttpError(409, 'Only a Verified incident can be assigned.')
  const responderId = Number(req.body?.responderId)
  const [rs] = await conn.query('SELECT responder_id, is_available FROM responders WHERE responder_id = ? FOR UPDATE', [responderId])
  if (!rs[0]) throw new HttpError(400, 'Choose a responder.')
  if (!rs[0].is_available) throw new HttpError(409, 'That responder is not available.')
  await conn.query('UPDATE incidents SET assigned_responder_id = ? WHERE incident_id = ?', [responderId, inc.id])
  await conn.query('UPDATE responders SET is_available = 0 WHERE responder_id = ?', [responderId])
  await setStatus(conn, inc, 'Assigned', req.user.id)
})

// BR-15: Assigned -> En Route
transitionRoute('/incidents/:ref/dispatch', 'updateResponseStatus', async (conn, req, inc) => {
  assertMayAct(req.user, inc)
  if (inc.status !== 'Assigned') throw new HttpError(409, 'Only an Assigned incident can be dispatched.')
  await setStatus(conn, inc, 'En Route', req.user.id)
})

// En Route -> On Scene (the responder jumps to the incident location)
transitionRoute('/incidents/:ref/on-scene', 'updateResponseStatus', async (conn, req, inc) => {
  assertMayAct(req.user, inc)
  if (inc.status !== 'En Route') throw new HttpError(409, 'Only an En Route incident can be marked On Scene.')
  await conn.query(
    'UPDATE responders SET last_latitude = ?, last_longitude = ?, last_location_at = ? WHERE responder_id = ?',
    [inc.lat, inc.lng, new Date(), inc.responderId]
  )
  await setStatus(conn, inc, 'On Scene', req.user.id)
})

// BR-17: On Scene -> Resolved (the responder becomes available again)
transitionRoute('/incidents/:ref/resolve', 'updateResponseStatus', async (conn, req, inc) => {
  assertMayAct(req.user, inc)
  if (inc.status !== 'On Scene') throw new HttpError(409, 'Only an On Scene incident can be resolved.')
  await conn.query('UPDATE responders SET is_available = 1 WHERE responder_id = ?', [inc.responderId])
  await setStatus(conn, inc, 'Resolved', req.user.id)
})

// ---------- responders ----------
router.get('/responders', authRequired, asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT r.responder_id AS id, r.name, r.unit_type AS unit, r.is_available AS available,
            r.last_latitude AS lat, r.last_longitude AS lng,
            r.home_latitude AS homeLat, r.home_longitude AS homeLng,
            (SELECT i.reference_no FROM incidents i JOIN incident_statuses s ON s.status_id = i.current_status_id
             WHERE i.assigned_responder_id = r.responder_id AND s.name <> 'Resolved' LIMIT 1) AS incidentRef
     FROM responders r ORDER BY r.responder_id`
  )
  let list = rows.map((r) => ({ ...r, available: !!r.available }))
  if (!can(req.user.role, 'viewAllIncidents')) {
    // BR-21: others only see the responders tied to the incidents they may see (and themselves)
    const v = visibility(req.user)
    const [mine] = await pool.query(`SELECT DISTINCT i.assigned_responder_id AS rid FROM incidents i${v.sql}`, v.params)
    const allowed = new Set(mine.map((m) => m.rid).filter((x) => x != null))
    if (req.user.responderId) allowed.add(req.user.responderId)
    list = list.filter((r) => allowed.has(r.id))
  }
  res.json(list)
}))

// BR-20: available / off duty, only when not working on an incident
router.patch('/responders/:id/availability', authRequired, requirePerm('updateAvailability'), asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (req.user.role !== 'ADMIN' && req.user.responderId !== id) throw new HttpError(403, 'You can only change your own availability.')
  if (typeof req.body?.available !== 'boolean') throw new HttpError(400, 'Send available as true or false.')
  const [busy] = await pool.query(
    `SELECT 1 FROM incidents i JOIN incident_statuses s ON s.status_id = i.current_status_id
     WHERE i.assigned_responder_id = ? AND s.name <> 'Resolved' LIMIT 1`,
    [id]
  )
  if (busy.length) throw new HttpError(409, 'Finish the current incident first.')
  await pool.query('UPDATE responders SET is_available = ? WHERE responder_id = ?', [req.body.available ? 1 : 0, id])
  res.json({ ok: true })
}))

// ---------- simulation speed ----------
router.get('/simulation', authRequired, (req, res) => res.json({ speed: getSpeed() }))

router.put('/simulation', authRequired, requirePerm('updateResponseStatus'), (req, res) => {
  const speed = Number(req.body?.speed)
  if (![1, 2, 4].includes(speed)) throw new HttpError(400, 'Speed must be 1, 2, or 4.')
  setSpeed(speed)
  res.json({ speed })
})

export default router
