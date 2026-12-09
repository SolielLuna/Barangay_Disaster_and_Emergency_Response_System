import bcrypt from 'bcryptjs'
import { PERMISSIONS } from './permissions.js'

// DEMONSTRATION DATA ONLY. Fills the database with the same sample data the demo used.
// Running it again wipes the tables and restores this data.
const TABLES = [
  'role_permissions', 'permissions', 'emergency_contacts', 'contact_categories', 'broadcasts',
  'alert_updates', 'alert_levels', 'evacuation_centers', 'hazard_zones', 'incident_status_history',
  'incidents', 'incident_statuses', 'hazard_types', 'responders', 'users', 'roles',
]

const STATUSES = ['Reported', 'Verified', 'Assigned', 'En Route', 'On Scene', 'Resolved']
const ago = (min) => new Date(Date.now() - min * 60000)

export async function seedDemoData(pool) {
  const passwordHash = await bcrypt.hash('demo123', 10)
  const conn = await pool.getConnection()
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0')
    for (const t of TABLES) await conn.query(`TRUNCATE TABLE ${t}`)
    await conn.query('SET FOREIGN_KEY_CHECKS = 1')
    await conn.beginTransaction()

    // Roles and permissions
    const roleNames = ['ADMIN', 'OFFICER', 'RESPONDER', 'RESIDENT']
    await conn.query('INSERT INTO roles (role_id, role_name) VALUES ?', [roleNames.map((n, i) => [i + 1, n])])
    await conn.query('INSERT INTO permissions (permission_id, permission_key, label) VALUES ?',
      [PERMISSIONS.map((p, i) => [i + 1, p.key, p.label])])
    const rolePerms = []
    PERMISSIONS.forEach((p, i) => p.roles.forEach((r) => rolePerms.push([roleNames.indexOf(r) + 1, i + 1])))
    await conn.query('INSERT INTO role_permissions (role_id, permission_id) VALUES ?', [rolePerms])

    // Lookup lists
    await conn.query('INSERT INTO hazard_types (hazard_type_id, name) VALUES ?',
      [['Flood', 'Fire', 'Landslide', 'Earthquake', 'Road Accident', 'Other'].map((n, i) => [i + 1, n])])
    await conn.query('INSERT INTO incident_statuses (status_id, name, sort_order) VALUES ?',
      [STATUSES.map((n, i) => [i + 1, n, i + 1])])
    await conn.query('INSERT INTO alert_levels (level_id, code, title, action_text, color_hex) VALUES ?', [[
      [1, 'GREEN',  'Normal conditions',            'No action needed. Stay informed.', '#1f9d55'],
      [2, 'YELLOW', 'Advisory: be prepared',        'Prepare your go-bag and review your evacuation route.', '#e0a800'],
      [3, 'ORANGE', 'Warning: prepare to evacuate', 'Be ready to leave. Move vulnerable family members first.', '#e8710a'],
      [4, 'RED',    'Emergency: evacuate now',      'Leave immediately for the nearest evacuation center.', '#d62839'],
    ]])

    // Users (demo password for all: demo123)
    const now = new Date()
    await conn.query('INSERT INTO users (user_id, role_id, full_name, email, password_hash, created_at) VALUES ?', [[
      [1, 1, 'Alex Admin',     'admin@bantay.demo',      passwordHash, now],
      [2, 2, 'Olivia Officer', 'officer@bantay.demo',    passwordHash, now],
      [3, 3, 'Rico Responder', 'responder@bantay.demo',  passwordHash, now],
      [4, 4, 'Rosa Resident',  'resident@bantay.demo',   passwordHash, now],
      [5, 4, 'Pedro Santos',   'resident2@bantay.demo',  passwordHash, now],
    ]])

    // Responders
    await conn.query(
      `INSERT INTO responders (responder_id, user_id, name, unit_type, is_available,
         home_latitude, home_longitude, last_latitude, last_longitude, last_location_at) VALUES ?`, [[
      [1, 3,    'Rescue Team A',  'Rescue',  0, 10.3170, 123.8885, 10.3170, 123.8885, now],
      [2, null, 'Medic Unit 1',   'Medical', 0, 10.3135, 123.8880, 10.3144, 123.8910, now],
      [3, null, 'Fire Volunteer', 'Fire',    1, 10.3170, 123.8895, 10.3170, 123.8895, now],
      [4, null, 'Rescue Team B',  'Rescue',  1, 10.3180, 123.8870, 10.3180, 123.8870, now],
      [5, null, 'Tanod Patrol 1', 'Patrol',  1, 10.3125, 123.8865, 10.3125, 123.8865, now],
    ]])

    // Incidents 138 to 142 (the next new report becomes BB-2026-0143)
    const incidents = [
      // id, reported_by, hazard, description, urgency, lat, lng, note, status_id, responder, minutes ago
      [142, 4, 1, 'Creek water is rising and entering several houses.', 'High', 10.3153, 123.8858, 'Purok 3, near the creek', 4, 1, 14],
      [141, 5, 5, 'Motorcycle and tricycle collision. One person injured.', 'Medium', 10.3144, 123.8910, 'National Highway, Km 12', 5, 2, 28],
      [140, 5, 2, 'Smoke coming from a house near the market.', 'High', 10.3128, 123.8890, 'Purok 1, Sitio Centro', 2, null, 41],
      [139, 4, 3, 'Soil and rocks have slid onto the footpath.', 'Medium', 10.3188, 123.8912, 'Upper Purok 5 slope', 1, null, 62],
      [138, 5, 6, 'Tree fell across the road. Already cleared.', 'Low', 10.3165, 123.8878, 'Fallen tree, Purok 2', 6, 3, 125],
    ]
    const history = []
    for (const [id, by, hz, desc, urg, lat, lng, note, statusId, responder, mins] of incidents) {
      await conn.query(
        `INSERT INTO incidents (incident_id, reference_no, reported_by, hazard_type_id, description, urgency,
           latitude, longitude, location_note, photo_path, current_status_id, assigned_responder_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
        [id, `BB-2026-${String(id).padStart(4, '0')}`, by, hz, desc, urg, lat, lng, note, statusId, responder, ago(mins), ago(mins)]
      )
      for (let s = 1; s <= statusId; s++) {
        history.push([id, s, s === 1 ? by : 2, ago(Math.max(0, mins - (s - 1) * 3))])
      }
    }
    await conn.query('INSERT INTO incident_status_history (incident_id, status_id, changed_by, changed_at) VALUES ?', [history])

    // Map data
    await conn.query(
      `INSERT INTO hazard_zones (zone_id, name, hazard_type_id, severity, center_latitude, center_longitude, radius_m) VALUES ?`, [[
      [1, 'Creek flood zone', 1, 'High',   10.3150, 123.8860, 260],
      [2, 'Upper slope',      3, 'Medium', 10.3190, 123.8915, 220],
      [3, 'Market fire risk', 2, 'Low',    10.3128, 123.8890, 150],
    ]])
    await conn.query(
      `INSERT INTO evacuation_centers (center_id, name, address, latitude, longitude, capacity, occupancy, updated_at) VALUES ?`, [[
      [1, 'Barangay Covered Court', 'Main Road, Purok 2',        10.3172, 123.8871, 200, 64,  now],
      [2, 'Elementary School Gym',  'School Street, Purok 4',    10.3139, 123.8902, 350, 301, now],
      [3, 'Parish Hall',            'Church Road, Sitio Centro', 10.3121, 123.8849, 120, 120, now],
      [4, 'Day Care Center',        'Upper Purok 5',             10.3185, 123.8923, 60,  12,  now],
    ]])

    // Alerts and broadcasts
    await conn.query('INSERT INTO alert_updates (level_id, note, issued_by, issued_at) VALUES (?, ?, ?, ?)',
      [3, 'Heavy rainfall expected. Low-lying areas along the creek may flood.', 2, ago(90)])
    await conn.query('INSERT INTO broadcasts (level_id, title, message, author_id, created_at) VALUES ?', [[
      [1, 'Evacuation drill completed', 'Thank you to everyone who joined the quarterly drill.', 2, ago(14000)],
      [2, 'Rainfall advisory', 'Moderate to heavy rain expected tonight. Avoid unnecessary travel.', 2, ago(1500)],
      [3, 'Prepare for possible evacuation', 'Residents near the creek should prepare go-bags and know their evacuation center.', 2, ago(90)],
    ]])

    // Emergency contacts (made-up numbers)
    await conn.query('INSERT INTO contact_categories (category_id, name, icon, sort_order) VALUES ?', [[
      [1, 'Barangay Emergency Hotline', 'Phone', 1],
      [2, 'Barangay Officials', 'Users', 2],
      [3, 'Police Station', 'ShieldAlert', 3],
      [4, 'Fire Department', 'Flame', 4],
      [5, 'Ambulance / Medical Services', 'HeartPulse', 5],
    ]])
    await conn.query('INSERT INTO emergency_contacts (category_id, name, role_title, phone, is_hotline) VALUES ?', [[
      [1, 'Barangay Emergency Hotline', '24/7 hotline (sample)', '(000) 555-0100', 1],
      [2, 'Hon. Juan Dela Cruz', 'Punong Barangay (Captain)', '(000) 555-0101', 0],
      [2, 'Hon. Maria Santos', 'Kagawad, Peace and Order', '(000) 555-0102', 0],
      [2, 'Hon. Pedro Reyes', 'Kagawad, Health', '(000) 555-0103', 0],
      [2, 'Ana Lopez', 'Barangay Secretary', '(000) 555-0104', 0],
      [3, 'Municipal Police Station (sample)', 'Peace and order, crime reports', '(000) 555-0110', 0],
      [4, 'Fire Station (sample)', 'Fires and rescue', '(000) 555-0120', 0],
      [5, 'Rural Health Unit (sample)', 'Medical help and first aid', '(000) 555-0130', 0],
      [5, 'Ambulance Service (sample)', 'Patient transport', '(000) 555-0131', 0],
    ]])

    await conn.commit()
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}
