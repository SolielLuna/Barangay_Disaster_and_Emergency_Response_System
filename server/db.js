import mysql from 'mysql2/promise'
import dotenv from 'dotenv'

dotenv.config()

// timezone 'Z' means all dates are saved and read as UTC, so times stay correct.
// decimalNumbers returns latitude and longitude as numbers instead of text.
export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'bantaybarangay',
  waitForConnections: true,
  connectionLimit: 10,
  timezone: 'Z',
  decimalNumbers: true,
})
