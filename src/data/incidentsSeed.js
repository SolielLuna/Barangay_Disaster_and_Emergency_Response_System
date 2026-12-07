// DEMONSTRATION DATA ONLY. Starting incidents and responders for the demo.
const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString()

export const HAZARD_TYPES = ['Flood', 'Fire', 'Landslide', 'Earthquake', 'Road Accident', 'Other']
export const URGENCY_LEVELS = ['Low', 'Medium', 'High', 'Critical']
export const STATUSES = ['Reported', 'Verified', 'Assigned', 'En Route', 'On Scene', 'Resolved']

// Builds a status history up to the given status index, starting `agoMin` minutes ago.
const history = (agoMin, upToIndex) =>
  STATUSES.slice(0, upToIndex + 1).map((status, i) => ({ status, at: minsAgo(Math.max(0, agoMin - i * 3)) }))

export const seedIncidents = () => [
  { ref: 'BB-2026-0142', type: 'Flood', urgency: 'High', status: 'En Route', place: 'Purok 3, near the creek',
    description: 'Creek water is rising and entering several houses.', lat: 10.3153, lng: 123.8858, photo: null, reportedBy: 'u-resident',
    responderId: 1, createdAt: minsAgo(14), history: history(14, 3) },
  { ref: 'BB-2026-0141', type: 'Road Accident', urgency: 'Medium', status: 'On Scene', place: 'National Highway, Km 12',
    description: 'Motorcycle and tricycle collision. One person injured.', lat: 10.3144, lng: 123.8910, photo: null, reportedBy: null,
    responderId: 2, createdAt: minsAgo(28), history: history(28, 4) },
  { ref: 'BB-2026-0140', type: 'Fire', urgency: 'High', status: 'Verified', place: 'Purok 1, Sitio Centro',
    description: 'Smoke coming from a house near the market.', lat: 10.3128, lng: 123.8890, photo: null, reportedBy: null,
    responderId: null, createdAt: minsAgo(41), history: history(41, 1) },
  { ref: 'BB-2026-0139', type: 'Landslide', urgency: 'Medium', status: 'Reported', place: 'Upper Purok 5 slope',
    description: 'Soil and rocks have slid onto the footpath.', lat: 10.3188, lng: 123.8912, photo: null, reportedBy: 'u-resident',
    responderId: null, createdAt: minsAgo(62), history: history(62, 0) },
  { ref: 'BB-2026-0138', type: 'Other', urgency: 'Low', status: 'Resolved', place: 'Fallen tree, Purok 2',
    description: 'Tree fell across the road. Already cleared.', lat: 10.3165, lng: 123.8878, photo: null, reportedBy: null,
    responderId: 3, createdAt: minsAgo(125), history: history(125, 5) },
]

export const seedResponders = () => [
  { id: 1, name: 'Rescue Team A',  unit: 'Rescue',  available: false, lat: 10.3170, lng: 123.8885, homeLat: 10.3170, homeLng: 123.8885, incidentRef: 'BB-2026-0142' },
  { id: 2, name: 'Medic Unit 1',   unit: 'Medical', available: false, lat: 10.3144, lng: 123.8910, homeLat: 10.3135, homeLng: 123.8880, incidentRef: 'BB-2026-0141' },
  { id: 3, name: 'Fire Volunteer', unit: 'Fire',    available: true,  lat: 10.3170, lng: 123.8895, homeLat: 10.3170, homeLng: 123.8895, incidentRef: null },
  { id: 4, name: 'Rescue Team B',  unit: 'Rescue',  available: true,  lat: 10.3180, lng: 123.8870, homeLat: 10.3180, homeLng: 123.8870, incidentRef: null },
  { id: 5, name: 'Tanod Patrol 1', unit: 'Patrol',  available: true,  lat: 10.3125, lng: 123.8865, homeLat: 10.3125, homeLng: 123.8865, incidentRef: null },
]
