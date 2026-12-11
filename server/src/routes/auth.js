import { Router } from 'express'
import { pool } from '../config/db.js'
import { signToken, authRequired, getUser } from '../middleware/auth.js'
import { verifyPassword } from '../services/passwords.js'
import { asyncHandler, HttpError } from '../utils/http.js'

const router = Router()

// POST /api/auth/login  { email, password }  ->  200 { token, user }
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.')
  const [rows] = await pool.query('SELECT user_id, password_hash FROM users WHERE email = ?', [String(email).trim()])
  const row = rows[0]
  if (!row || !verifyPassword(String(password), row.password_hash)) throw new HttpError(401, 'Wrong email or password.')
  res.json({ token: signToken(row.user_id), user: await getUser(row.user_id) })
}))

// GET /api/auth/me  ->  the signed-in user, with their permissions
router.get('/me', authRequired, (req, res) => res.json(req.user))

export default router