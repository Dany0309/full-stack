// db.js
const Database = require("better-sqlite3");

// создаём/открываем файл базы данных
const db = new Database("auth.db");

// создаём таблицу, если её ещё нет
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

module.exports = db;
