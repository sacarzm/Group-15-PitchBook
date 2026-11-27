import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { pool } from '../db.js'
const router = Router()
router.post('/register', async (req,res) => {
  try {
    const {name,email,password} = req.body
    if (!name?.trim() || !email?.trim() || !password || password.length < 8)
      return res.status(400).json({message:'Name, valid email, and password of at least 8 characters are required.'})
    const [exists] = await pool.execute('SELECT id FROM users WHERE email=?',[email.toLowerCase().trim()])
    if (exists.length) return res.status(409).json({message:'An account with this email already exists.'})
    const hash = await bcrypt.hash(password,12)
    const [result] = await pool.execute('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)',[name.trim(),email.toLowerCase().trim(),hash])
    const user={id:result.insertId,name:name.trim(),email:email.toLowerCase().trim(),role:'user'}
    const token=jwt.sign(user,process.env.JWT_SECRET,{expiresIn:'8h'})
    res.status(201).json({user,token})
  } catch(err) { console.error(err); res.status(500).json({message:'Could not create account. Check database setup.'}) }
})
router.post('/login', async (req,res) => {
  try {
    const {email,password}=req.body
    const [rows]=await pool.execute('SELECT id,name,email,password_hash,role FROM users WHERE email=?',[String(email||'').toLowerCase().trim()])
    if (!rows.length || !(await bcrypt.compare(password||'',rows[0].password_hash)))
      return res.status(401).json({message:'Email or password is incorrect.'})
    const {password_hash,...user}=rows[0]
    const token=jwt.sign(user,process.env.JWT_SECRET,{expiresIn:'8h'})
    res.json({user,token})
  } catch(err) { console.error(err); res.status(500).json({message:'Could not sign in. Check database setup.'}) }
})
export default router
