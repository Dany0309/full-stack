// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Вспомогательные подготовленные запросы SQLite
const stmtFindByEmail = db.prepare('SELECT * FROM users WHERE email = ?');
const stmtFindById = db.prepare(
  'SELECT id, name, email, created_at FROM users WHERE id = ?'
);
const stmtInsertUser = db.prepare(
  'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)'
);

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Заполните все поля' });
    }

    // есть ли пользователь с таким email
    const existing = stmtFindByEmail.get(email);
    if (existing) {
      return res
        .status(400)
        .json({ message: 'Пользователь с таким email уже существует' });
    }

    // хешируем пароль
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // вставляем
    const info = stmtInsertUser.run(name, email, passwordHash);
    const newUserId = info.lastInsertRowid;

    const user = stmtFindById.get(newUserId);

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return res.status(201).json({
      token,
      user,
    });
  } catch (err) {
    console.error('Ошибка регистрации:', err);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Укажите email и пароль' });
    }

    const user = stmtFindByEmail.get(email);
    if (!user) {
      return res
        .status(400)
        .json({ message: 'Неверный email или пароль' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res
        .status(400)
        .json({ message: 'Неверный email или пароль' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error('Ошибка логина:', err);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

// GET /api/auth/me — защищённый маршрут
router.get('/me', auth, (req, res) => {
  try {
    const user = stmtFindById.get(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'Пользователь не найден' });
    }
    res.json(user);
  } catch (err) {
    console.error('Ошибка /me:', err);
    res.status(500).json({ message: 'Ошибка сервера' });
  }
});

module.exports = router;