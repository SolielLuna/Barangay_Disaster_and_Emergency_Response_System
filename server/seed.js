import { pool } from './db.js'
import { seedDemoData } from './seedData.js'

// Run with:  npm run seed
try {
  await seedDemoData(pool)
  console.log('Demo data loaded. You can sign in with admin@bantay.demo / demo123')
} catch (err) {
  console.error('Seeding failed:', err.message)
  console.error('Did you run database/schema.sql first, and is your .env correct?')
  process.exitCode = 1
} finally {
  await pool.end()
}
