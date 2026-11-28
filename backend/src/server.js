import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import authRoutes from './routes/auth.js'
import bookingRoutes from './routes/bookings.js'
import adminRoutes from './routes/admin.js'
import pitchRoutes from './routes/pitches.js'
import {pool} from './db.js'
dotenv.config()
if(!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env and set it.')
const app=express()
const allowedOrigins=(process.env.CLIENT_URL||'http://localhost:5173')
  .split(',')
  .map(origin=>origin.trim())
  .filter(Boolean)
if(!allowedOrigins.length) throw new Error('CLIENT_URL must contain at least one allowed frontend origin.')
app.use(cors({origin:allowedOrigins}))
app.use(express.json())
app.get('/api/health',async(req,res)=>{
 try{await pool.query('SELECT 1');res.json({status:'ok',database:'connected'})}
 catch{res.status(503).json({status:'error',database:'not connected'})}
})
app.use('/api/auth',authRoutes)
app.use('/api/bookings',bookingRoutes)
app.use('/api/admin',adminRoutes)
app.use('/api/pitches',pitchRoutes)
app.use((req,res)=>res.status(404).json({message:'API route not found.'}))
const port=Number(process.env.PORT||5000)
app.listen(port,()=>console.log(`PitchBook API running at http://localhost:${port}`))
