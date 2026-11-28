import { Router } from 'express'
import { pool } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'

const router=Router()
router.use(requireAuth,requireAdmin)

router.get('/bookings',async(req,res)=>{
 try {
  const [rows]=await pool.execute(`SELECT b.id,u.name AS user_name,u.email AS user_email,p.name AS pitch,
    DATE_FORMAT(b.booking_date,'%Y-%m-%d') AS booking_date,
    TIME_FORMAT(b.start_time,'%H:%i:%s') AS start_time,
    TIME_FORMAT(b.end_time,'%H:%i:%s') AS end_time,b.team_name,b.status,
    DATE_FORMAT(b.created_at,'%Y-%m-%dT%H:%i:%s') AS created_at
    FROM bookings b
    JOIN users u ON u.id=b.user_id
    JOIN pitches p ON p.id=b.pitch_id
    ORDER BY CASE WHEN b.status='pending' THEN 0 ELSE 1 END,b.booking_date,b.start_time`)
  res.json(rows)
 } catch(err){console.error(err);res.status(500).json({message:'Could not load booking requests.'})}
})

router.patch('/bookings/:id/status',async(req,res)=>{
 const id=Number(req.params.id)
 const status=req.body?.status
 if(!Number.isSafeInteger(id)||id<1) return res.status(400).json({message:'A valid booking ID is required.'})
 if(status!=='confirmed'&&status!=='rejected') return res.status(400).json({message:'Choose confirmed or rejected.'})

 let connection
 try {
  connection=await pool.getConnection()
  await connection.beginTransaction()
  const [bookings]=await connection.execute(
   'SELECT id,pitch_id,booking_date,start_time,end_time,status FROM bookings WHERE id=? FOR UPDATE',[id])
  if(!bookings.length){
   await connection.rollback()
   return res.status(404).json({message:'Booking request not found.'})
  }
  if(bookings[0].status!=='pending'){
   await connection.rollback()
   return res.status(409).json({message:'This booking request has already been reviewed.'})
  }
  if(status==='confirmed'){
   const booking=bookings[0]
   const [overlaps]=await connection.execute(`SELECT id FROM bookings
    WHERE pitch_id=? AND booking_date=? AND id<>?
    AND status IN ('pending','confirmed') AND start_time < ? AND end_time > ? FOR UPDATE`,
    [booking.pitch_id,booking.booking_date,id,booking.end_time,booking.start_time])
   if(overlaps.length){
    await connection.rollback()
    return res.status(409).json({message:'Another pending or confirmed booking overlaps this time slot. Review it first.'})
   }
  }
  await connection.execute(`UPDATE bookings SET status=? WHERE id=? AND status='pending'`,[status,id])
  await connection.commit()
  res.json({id,status,message:`Booking ${status}.`})
 } catch(err){
  if(connection) await connection.rollback()
  console.error(err)
  res.status(500).json({message:'Could not update booking request.'})
 } finally {
  if(connection) connection.release()
 }
})

export default router
