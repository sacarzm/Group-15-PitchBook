import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, description FROM pitches WHERE is_active=TRUE ORDER BY id'
    )
    res.json(rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Could not load pitches.' })
  }
})

export default router
