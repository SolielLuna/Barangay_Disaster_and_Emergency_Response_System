// DEMONSTRATION DATA ONLY. Sample coordinates, not real hazard zones or responders.
// To move the map to your own barangay, change MAP_CENTER and the lat/lng values
// here and in the shelters list in mockData.js.

export const MAP_CENTER = [10.3157, 123.8885]

export const SEVERITY_COLORS = { High: '#d62839', Medium: '#e8710a', Low: '#e0a800' }

export const hazardZones = [
  { id: 1, name: 'Creek flood zone',   type: 'Flood',     severity: 'High',   center: [10.3150, 123.8860], radius: 260 },
  { id: 2, name: 'Upper slope',        type: 'Landslide', severity: 'Medium', center: [10.3190, 123.8915], radius: 220 },
  { id: 3, name: 'Market fire risk',   type: 'Fire',      severity: 'Low',    center: [10.3128, 123.8890], radius: 150 },
]

export const mapIncidents = [
  { ref: 'BB-2026-0142', type: 'Flood',         status: 'En Route', lat: 10.3153, lng: 123.8858 },
  { ref: 'BB-2026-0141', type: 'Road Accident', status: 'On Scene', lat: 10.3144, lng: 123.8910 },
  { ref: 'BB-2026-0139', type: 'Landslide',     status: 'Reported', lat: 10.3188, lng: 123.8912 },
]

export const responders = [
  { id: 1, name: 'Rescue Team A',  unit: 'Rescue',  available: false, lat: 10.3160, lng: 123.8872 },
  { id: 2, name: 'Medic Unit 1',   unit: 'Medical', available: true,  lat: 10.3135, lng: 123.8880 },
  { id: 3, name: 'Fire Volunteer', unit: 'Fire',    available: true,  lat: 10.3170, lng: 123.8895 },
]
