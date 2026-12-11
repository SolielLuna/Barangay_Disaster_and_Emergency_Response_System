import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import { loadPermissions } from './auth.js'
import { startSimulation } from './simulation.js'
import { UPLOAD_DIR } from './util.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import incidentRoutes from './routes/incidents.js'
import mapRoutes from './routes/map.js'
import alertRoutes from './routes/alerts.js'
import adminRoutes from './routes/admin.js'

const app = express()

app.use(cors({ origin: (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((s) => s.trim()) }))
app.use(express.json({ limit: '6mb' })) // reports can include a photo
app.use('/uploads', express.static(UPLOAD_DIR))

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true })
  } catch {
    res.status(500).json({ ok: false })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api', incidentRoutes) // /incidents, /responders, /simulation
app.use('/api', mapRoutes) // /shelters, /hazard-zones
app.use('/api', alertRoutes) // /alert, /broadcasts, /contacts
app.use('/api/admin', adminRoutes)

app.use((req, res) => res.status(404).json({ error: 'Not found.' }))

// Error handler: friendly messages for known problems, a generic one for the rest.
app.use((err, req, res, next) => {
  void next
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'That upload is too large.' })
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

const port = Number(process.env.PORT || 4000)

try {
  await loadPermissions()
} catch (err) {
  console.error('Could not read the database:', err.message)
  console.error('Check that MySQL is running, database/schema.sql was run, "npm run seed" was run, and server/.env is correct.')
  process.exit(1)
}

startSimulation()
app.listen(port, () => console.log(`BantayBarangay server running at http://localhost:${port}`))
