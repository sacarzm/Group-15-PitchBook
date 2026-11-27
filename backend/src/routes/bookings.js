import { Router } from 'express'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/auth.js'
const router=Router()
router.use(requireAuth)
router.get('/',async(req,res)=>{
 try {
  const [rows]=await pool.execute(`SELECT b.id,p.name AS pitch,
    DATE_FORMAT(b.booking_date,'%Y-%m-%d') AS booking_date,
    TIME_FORMAT(b.start_time,'%H:%i:%s') AS start_time,
    TIME_FORMAT(b.end_time,'%H:%i:%s') AS end_time,b.team_name,b.status,
    DATE_FORMAT(b.created_at,'%Y-%m-%dT%H:%i:%s') AS created_at
    FROM bookings b JOIN pitches p ON p.id=b.pitch_id WHERE b.user_id=? ORDER BY b.booking_date DESC,b.start_time DESC`,[req.user.id])
  res.json(rows)
 } catch(err){console.error(err);res.status(500).json({message:'Could not load bookings.'})}
})
router.post('/',async(req,res)=>{
 try {
  const {pitch_id,booking_date,start_time,end_time,team_name}=req.body
  if(!pitch_id||!booking_date||!start_time||!end_time||!team_name?.trim()||start_time>=end_time)
    return res.status(400).json({message:'Enter a pitch, team, date, and valid time range.'})
  const connection=await pool.getConnection()
  try {
   await connection.beginTransaction()
   const [pitches]=await connection.execute('SELECT id FROM pitches WHERE id=? AND is_active=TRUE',[pitch_id])
   if(!pitches.length){await connection.rollback();return res.status(400).json({message:'Choose an active pitch.'})}
   const [overlap]=await connection.execute(`SELECT id FROM bookings WHERE pitch_id=? AND booking_date=?
    AND status IN ('pending','confirmed') AND start_time < ? AND end_time > ? FOR UPDATE`,
    [pitch_id,booking_date,end_time,start_time])
   if(overlap.length){await connection.rollback();return res.status(409).json({message:'This pitch already has a booking during that time.'})}
   const [r]=await connection.execute(`INSERT INTO bookings(user_id,pitch_id,booking_date,start_time,end_time,team_name,status)
    VALUES(?,?,?,?,?,?,'pending')`,[req.user.id,pitch_id,booking_date,start_time,end_time,team_name.trim()])
   await connection.commit();res.status(201).json({id:r.insertId,message:'Booking request submitted.'})
  } catch(e){await connection.rollback();throw e} finally{connection.release()}
 } catch(err){console.error(err);res.status(500).json({message:'Could not create booking.'})}
})
export default router
