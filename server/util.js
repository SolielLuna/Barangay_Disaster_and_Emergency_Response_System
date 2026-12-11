import path from 'path'
import { fileURLToPath } from 'url'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

// Lets route functions use async/await and passes errors to the error handler.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

export const UPLOAD_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uploads')

export const ROLE_LABELS = { ADMIN: 'Admin', OFFICER: 'Officer', RESPONDER: 'Responder', RESIDENT: 'Resident' }

// Straight-line distance in meters between two {lat, lng} points.
export function distanceMeters(a, b) {
  const R = 6371000
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

// Moves a point toward a target by `meters`. Returns the new point and whether it arrived.
export function moveToward(from, to, meters) {
  const d = distanceMeters(from, to)
  if (d <= meters) return { lat: to.lat, lng: to.lng, arrived: true }
  const f = meters / d
  return { lat: from.lat + (to.lat - from.lat) * f, lng: from.lng + (to.lng - from.lng) * f, arrived: false }
}
