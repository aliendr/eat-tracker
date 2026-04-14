const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new DatabaseSync(path.join(DATA_DIR, 'tracker.db'));

// Enable WAL mode for better concurrent reads
db.exec('PRAGMA journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS user_data (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    xp INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0,
    last_log_date TEXT,
    total_logs INTEGER DEFAULT 0,
    updated_at INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE TABLE IF NOT EXISTS entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    mood TEXT NOT NULL,
    hunger INTEGER,
    food TEXT,
    entry_time TEXT NOT NULL,
    entry_date TEXT NOT NULL,
    ts INTEGER NOT NULL,
    created_at INTEGER DEFAULT (strftime('%s','now'))
  );

  CREATE INDEX IF NOT EXISTS idx_entries_user ON entries(user_id, ts DESC);
`);

// Prepared statements
const stmts = {
  createUser: db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)'),
  findUser: db.prepare('SELECT * FROM users WHERE username = ?'),

  getUserData: db.prepare('SELECT * FROM user_data WHERE user_id = ?'),
  upsertUserData: db.prepare(`
    INSERT INTO user_data (user_id, xp, streak, last_log_date, total_logs, updated_at)
    VALUES (?, ?, ?, ?, ?, strftime('%s','now'))
    ON CONFLICT(user_id) DO UPDATE SET
      xp = excluded.xp,
      streak = excluded.streak,
      last_log_date = excluded.last_log_date,
      total_logs = excluded.total_logs,
      updated_at = excluded.updated_at
  `),

  addEntry: db.prepare(`
    INSERT INTO entries (user_id, mood, hunger, food, entry_time, entry_date, ts)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `),
  getEntries: db.prepare('SELECT * FROM entries WHERE user_id = ? ORDER BY ts DESC LIMIT 500'),
  deleteEntry: db.prepare('DELETE FROM entries WHERE id = ? AND user_id = ?'),
};

module.exports = { db, stmts };
