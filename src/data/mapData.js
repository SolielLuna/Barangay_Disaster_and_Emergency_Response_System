// Where the map first opens. The hazard zones, evacuation centers, incidents, and responders
// now come from the MySQL database. To move the map to your own barangay, change MAP_CENTER
// here and the coordinates in the database (see database / server/seedData.js).

export const MAP_CENTER = [10.3157, 123.8885]

export const SEVERITY_COLORS = { High: '#d62839', Medium: '#e8710a', Low: '#e0a800' }
