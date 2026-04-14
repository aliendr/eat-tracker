require('dotenv').config();
const express = require('express');
const path = require('path');
const { register, login, verifyToken } = require('./src/auth');
const { stmts } = require('./src/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ── Auth middleware ────────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Нужна авторизация' });
  }
  try {
    req.user = verifyToken(header.slice(7));
    next();
  } catch {
    res.status(401).json({ error: 'Токен недействителен или истёк' });
  }
}

// ── Auth routes ────────────────────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  try {
    const result = await register(req.body.username, req.body.password);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const result = await login(req.body.username, req.body.password);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ error: err.message });
  }
});

// ── Data routes ────────────────────────────────────────────────────────────────
// GET /api/data — load full user state
app.get('/api/data', requireAuth, (req, res) => {
  const { userId } = req.user;
  const meta = stmts.getUserData.get(userId) || { xp: 0, streak: 0, last_log_date: null, total_logs: 0 };
  const entries = stmts.getEntries.all(userId).map(e => ({
    id: e.id,
    mood: e.mood,
    hunger: e.hunger,
    food: e.food,
    time: e.entry_time,
    date: e.entry_date,
    ts: e.ts,
  }));

  res.json({
    xp: meta.xp,
    streak: meta.streak,
    lastLogDate: meta.last_log_date,
    totalLogs: meta.total_logs,
    entries,
  });
});

// POST /api/entries — add new entry
app.post('/api/entries', requireAuth, (req, res) => {
  const { userId } = req.user;
  const { mood, hunger, food, time, date, ts, xp, streak, lastLogDate, totalLogs } = req.body;

  if (!mood || !ts) {
    return res.status(400).json({ error: 'mood и ts обязательны' });
  }

  stmts.addEntry.run(userId, mood, hunger || null, food || null, time, date, ts);
  stmts.upsertUserData.run(userId, xp, streak, lastLogDate, totalLogs);

  res.json({ ok: true });
});

// DELETE /api/entries/:id — delete entry
app.delete('/api/entries/:id', requireAuth, (req, res) => {
  const { userId } = req.user;
  const result = stmts.deleteEntry.run(parseInt(req.params.id), userId);
  if (result.changes === 0) return res.status(404).json({ error: 'Запись не найдена' });
  res.json({ ok: true });
});

// ── Serve app ──────────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🥗 Eat Tracker запущен: http://localhost:${PORT}`);
});

process.on('uncaughtException', (err) => console.error('Uncaught:', err.message));
process.on('unhandledRejection', (err) => console.error('Rejection:', err?.message || err));
