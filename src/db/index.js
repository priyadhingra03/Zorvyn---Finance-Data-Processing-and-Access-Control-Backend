'use strict';

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = process.env.NODE_ENV === 'test'
  ? ':memory:'
  : path.join(__dirname, '../../finance.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    migrate(db);
    seedAdmin(db);
  }
  return db;
}

function migrate(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      email      TEXT    NOT NULL UNIQUE,
      password   TEXT    NOT NULL,
      name       TEXT    NOT NULL,
      role       TEXT    NOT NULL DEFAULT 'viewer' CHECK(role IN ('viewer','analyst','admin')),
      status     TEXT    NOT NULL DEFAULT 'active'  CHECK(status IN ('active','inactive')),
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL REFERENCES users(id),
      amount     REAL    NOT NULL CHECK(amount > 0),
      type       TEXT    NOT NULL CHECK(type IN ('income','expense')),
      category   TEXT    NOT NULL,
      date       TEXT    NOT NULL,
      notes      TEXT,
      deleted_at TEXT    DEFAULT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_records_user    ON financial_records(user_id);
    CREATE INDEX IF NOT EXISTS idx_records_type    ON financial_records(type);
    CREATE INDEX IF NOT EXISTS idx_records_date    ON financial_records(date);
    CREATE INDEX IF NOT EXISTS idx_records_category ON financial_records(category);
  `);
}

function seedAdmin(db) {
  const existing = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (!existing) {
    const hash = bcrypt.hashSync('Admin@123', 10);
    db.prepare(`
      INSERT INTO users (email, password, name, role, status)
      VALUES (?, ?, ?, 'admin', 'active')
    `).run('admin@example.com', hash, 'System Admin');
  }
}

// For test isolation: close and reset db singleton
function resetDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { getDb, resetDb };
