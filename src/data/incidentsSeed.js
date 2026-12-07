// DEMONSTRATION DATA ONLY. Starting incidents for the demo.
const minsAgo = (m) => new Date(Date.now() - m * 60000).toISOString()

export const HAZARD_TYPES = ['Flood', 'Fire', 'Landslide', 'Earthquake', 'Road Accident', 'Other']
export const URGENCY_LEVELS = ['Low', 'Medium', 'High', 'Critical']
export const STATUSES = ['Reported', 'Verified', 'Assigned', 'En Route', 'On Scene', 'Resolved']

export const seedIncidents = () => [
  { ref: 'BB-2026-0142', type: 'Flood', urgency: 'High', status: 'En Route', place: 'Purok 3, near the creek',
    description: 'Creek water is rising and entering several houses.', lat: 10.3153, lng: 123.8858, photo: null, mine: false, createdAt: minsAgo(10) },
  { ref: 'BB-2026-0141', type: 'Road Accident', urgency: 'Medium', status: 'On Scene', place: 'National Highway, Km 12',
    description: 'Motorcycle and tricycle collision. One person injured.', lat: 10.3144, lng: 123.8910, photo: null, mine: false, createdAt: minsAgo(24) },
  { ref: 'BB-2026-0140', type: 'Fire', urgency: 'High', status: 'Verified', place: 'Purok 1, Sitio Centro',
    description: 'Smoke coming from a house near the market.', lat: 10.3128, lng: 123.8890, photo: null, mine: false, createdAt: minsAgo(41) },
  { ref: 'BB-2026-0139', type: 'Landslide', urgency: 'Medium', status: 'Reported', place: 'Upper Purok 5 slope',
    description: 'Soil and rocks have slid onto the footpath.', lat: 10.3188, lng: 123.8912, photo: null, mine: false, createdAt: minsAgo(62) },
  { ref: 'BB-2026-0138', type: 'Other', urgency: 'Low', status: 'Resolved', place: 'Fallen tree, Purok 2',
    description: 'Tree fell across the road. Already cleared.', lat: 10.3165, lng: 123.8878, photo: null, mine: false, createdAt: minsAgo(125) },
]
