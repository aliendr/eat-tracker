const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { stmts } = require('./db');

const JWT_SECRET = process.env.JWT_SECRET || 'eat-tracker-secret-change-in-prod';
const SALT_ROUNDS = 10;

async function register(username, password) {
  if (!username || username.length < 2 || username.length > 30) {
    throw Object.assign(new Error('Имя должно быть от 2 до 30 символов'), { status: 400 });
  }
  if (!password || password.length < 4) {
    throw Object.assign(new Error('Пароль должен быть от 4 символов'), { status: 400 });
  }

  const existing = stmts.findUser.get(username);
  if (existing) {
    throw Object.assign(new Error('Пользователь с таким именем уже существует'), { status: 409 });
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = stmts.createUser.run(username, hash);
  const userId = result.lastInsertRowid;

  return { token: signToken(userId, username), username };
}

async function login(username, password) {
  if (!username || !password) {
    throw Object.assign(new Error('Введи имя и пароль'), { status: 400 });
  }

  const user = stmts.findUser.get(username);
  if (!user) {
    throw Object.assign(new Error('Пользователь не найден'), { status: 401 });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    throw Object.assign(new Error('Неверный пароль'), { status: 401 });
  }

  return { token: signToken(user.id, user.username), username: user.username };
}

function signToken(userId, username) {
  return jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: '90d' });
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { register, login, verifyToken };
