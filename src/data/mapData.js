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
