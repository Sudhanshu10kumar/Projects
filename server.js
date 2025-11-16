import express from 'express';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'path';
import pool from './db.js';
import auth from './middleware/auth.js';

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(auth);
app.use(express.static('public'));

// helper to create/update stats row if missing
async function ensureStats(username){
  const [rows] = await pool.query('SELECT * FROM stats WHERE username=?', [username]);
  if(rows.length===0){
    await pool.query('INSERT INTO stats (username,wins,losses,ties) VALUES (?,0,0,0)', [username]);
    const [r2] = await pool.query('SELECT * FROM stats WHERE username=?', [username]);
    return r2[0];
  }
  return rows[0];
}

// auth routes
app.post('/api/auth/register', async (req,res) => {
  try{
    const { username, password } = req.body;
    if(!username || !password) return res.status(400).json({ error: 'username and password required' });
    const [exists] = await pool.query('SELECT id FROM users WHERE username=?', [username]);
    if(exists.length) return res.status(400).json({ error:'username taken' });
    const hash = await bcrypt.hash(password, 10);
    await pool.query('INSERT INTO users (username,passwordHash) VALUES (?,?)', [username, hash]);
    // create stats row
    await ensureStats(username);
    res.json({ message: 'registered' });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/auth/login', async (req,res) => {
  try{
    const { username, password } = req.body;
    if(!username || !password) return res.status(400).json({ error:'username and password required' });
    const [rows] = await pool.query('SELECT * FROM users WHERE username=?', [username]);
    if(rows.length===0) return res.status(400).json({ error:'invalid credentials' });
    const user = rows[0];
    const ok = await bcrypt.compare(password, user.passwordHash);
    if(!ok) return res.status(400).json({ error:'invalid credentials' });
    const token = jwt.sign({ username }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, username });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

// play route - updates stats; prefers authenticated user
app.post('/api/play', async (req,res) => {
  try{
    const username = req.username || req.body.username || 'Guest';
    const { move } = req.body;
    if(!move || !['rock','paper','scissors'].includes(move)) return res.status(400).json({ error: 'invalid move' });
    const options = ['rock','paper','scissors'];
    const cpu = options[Math.floor(Math.random()*3)];
    let result = 'tie';
    if((move==='rock'&&cpu==='scissors')||(move==='paper'&&cpu==='rock')||(move==='scissors'&&cpu==='paper')) result='win';
    else if(move!==cpu) result='lose';
    await ensureStats(username);
    if(result==='win') await pool.query('UPDATE stats SET wins = wins + 1 WHERE username=?', [username]);
    else if(result==='lose') await pool.query('UPDATE stats SET losses = losses + 1 WHERE username=?', [username]);
    else await pool.query('UPDATE stats SET ties = ties + 1 WHERE username=?', [username]);
    const [statsRows] = await pool.query('SELECT * FROM stats WHERE username=?', [username]);
    res.json({ cpu, result, stats: statsRows[0], user: username });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.get('/api/stats/:username', async (req,res) => {
  try{
    const uname = req.params.username;
    const [rows] = await pool.query('SELECT * FROM stats WHERE username=?', [uname]);
    if(rows.length===0) return res.status(404).json({ error:'not found' });
    res.json(rows[0]);
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.post('/api/reset', async (req,res) => {
  try{
    if(!req.username) return res.status(401).json({ error: 'login required' });
    const username = req.username;
    await pool.query('UPDATE stats SET wins=0,losses=0,ties=0 WHERE username=?', [username]);
    const [rows] = await pool.query('SELECT * FROM stats WHERE username=?', [username]);
    res.json({ message:'reset', stats: rows[0] });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
