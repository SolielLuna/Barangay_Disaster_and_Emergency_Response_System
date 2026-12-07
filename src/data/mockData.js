// DEMONSTRATION DATA ONLY. Not real incidents, people, or contacts.

export const ALERT_LEVELS = {
  GREEN:  { label: 'GREEN',  title: 'Normal conditions',            action: 'No action needed. Stay informed.',                          color: '#1f9d55' },
  YELLOW: { label: 'YELLOW', title: 'Advisory: be prepared',        action: 'Prepare your go-bag and review your evacuation route.',     color: '#e0a800' },
  ORANGE: { label: 'ORANGE', title: 'Warning: prepare to evacuate', action: 'Be ready to leave. Move vulnerable family members first.',  color: '#e8710a' },
  RED:    { label: 'RED',    title: 'Emergency: evacuate now',      action: 'Leave immediately for the nearest evacuation center.',      color: '#d62839' },
}

export const currentAlert = {
  level: 'ORANGE',
  issuedAt: 'Nov 28, 2026, 6:30 AM',
  issuedBy: 'Barangay Disaster Office (demo)',
  note: 'Heavy rainfall expected. Low-lying areas along the creek may flood.',
}

export const stats = [
  { id: 'active',   label: 'Active incidents',   value: 7,  hint: '3 need verification', tone: 'red' },
  { id: 'resp',     label: 'Responders on duty', value: 12, hint: '9 available',         tone: 'navy' },
  { id: 'shelters', label: 'Open shelters',      value: 4,  hint: '1 nearly full',       tone: 'orange' },
  { id: 'resolved', label: 'Resolved today',     value: 5,  hint: 'Since 12:00 AM',      tone: 'green' },
]

export const recentIncidents = [
  { ref: 'BB-2026-0142', type: 'Flood',         place: 'Purok 3, near the creek', urgency: 'High',   status: 'En Route', time: '10 min ago' },
  { ref: 'BB-2026-0141', type: 'Road Accident', place: 'National Highway, Km 12', urgency: 'Medium', status: 'On Scene', time: '24 min ago' },
  { ref: 'BB-2026-0140', type: 'Fire',          place: 'Purok 1, Sitio Centro',   urgency: 'High',   status: 'Verified', time: '41 min ago' },
  { ref: 'BB-2026-0139', type: 'Landslide',     place: 'Upper Purok 5 slope',     urgency: 'Medium', status: 'Reported', time: '1 hr ago' },
  { ref: 'BB-2026-0138', type: 'Other',         place: 'Fallen tree, Purok 2',    urgency: 'Low',    status: 'Resolved', time: '2 hr ago' },
]

export const announcements = [
  { id: 1, level: 'ORANGE', title: 'Prepare for possible evacuation', date: 'Nov 28, 2026', message: 'Residents near the creek should prepare go-bags and know their evacuation center.' },
  { id: 2, level: 'YELLOW', title: 'Rainfall advisory',               date: 'Nov 27, 2026', message: 'Moderate to heavy rain expected tonight. Avoid unnecessary travel.' },
  { id: 3, level: 'GREEN',  title: 'Evacuation drill completed',      date: 'Nov 20, 2026', message: 'Thank you to everyone who joined the quarterly drill.' },
]

export const shelters = [
  { id: 1, name: 'Barangay Covered Court', address: 'Main Road, Purok 2',        capacity: 200, occupancy: 64,  lat: 10.3172, lng: 123.8871 },
  { id: 2, name: 'Elementary School Gym',  address: 'School Street, Purok 4',    capacity: 350, occupancy: 301, lat: 10.3139, lng: 123.8902 },
  { id: 3, name: 'Parish Hall',            address: 'Church Road, Sitio Centro', capacity: 120, occupancy: 120, lat: 10.3121, lng: 123.8849 },
  { id: 4, name: 'Day Care Center',        address: 'Upper Purok 5',             capacity: 60,  occupancy: 12,  lat: 10.3185, lng: 123.8923 },
]

export function shelterStatus(s) {
  const pct = (s.occupancy / s.capacity) * 100
  if (pct >= 100) return { label: 'Full', tone: 'red', pct: 100 }
  if (pct >= 80)  return { label: 'Nearly Full', tone: 'orange', pct: Math.round(pct) }
  return { label: 'Available', tone: 'green', pct: Math.round(pct) }
}

// Navigation. `perm` is the permission needed to see the item (see auth/permissions.js).
export const navItems = [
  { to: '/',             label: 'Dashboard',            icon: 'LayoutDashboard', perm: null },
  { to: '/map',          label: 'Evacuation Map',       icon: 'Map',             perm: 'useMap' },
  { to: '/report',       label: 'Report Hazard',        icon: 'TriangleAlert',   perm: 'submitReport' },
  { to: '/incidents',    label: 'Incidents',            icon: 'ClipboardList',   perm: null },
  { to: '/tracking',     label: 'Live Tracking',        icon: 'Radio',           perm: null },
  { to: '/alerts',       label: 'Alerts',               icon: 'Megaphone',       perm: 'viewAlerts' },
  { to: '/contacts',     label: 'Emergency Contacts',   icon: 'Phone',           perm: 'viewContacts' },
  { to: '/instructions', label: 'Emergency Instructions', icon: 'BookOpen',      perm: 'viewInstructions' },
  { to: '/users',        label: 'Users',                icon: 'Users',           perm: 'manageUsers' },
]
