'use strict';

const bcrypt = require('bcryptjs');
const { getDb } = require('../db');
const { signToken } = require('../auth/jwt');

/**
 * Register a new user.
 * Role is forced to 'viewer' for self-registration.
 * Admins use POST /api/users to create users with specific roles.
 */
function register({ email, password, name }) {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    const err = new Error('Email is already registered');
    err.status = 409;
    err.code = 'EMAIL_CONFLICT';
    throw err;
  }

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare(`
    INSERT INTO users (email, password, name, role, status)
    VALUES (?, ?, ?, 'viewer', 'active')
  `).run(email, hash, name);

  return { id: result.lastInsertRowid, email, name, role: 'viewer' };
}

/**
 * Login and return a signed JWT.
 */
function login({ email, password }) {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.code = 'INVALID_CREDENTIALS';
    throw err;
  }

  if (user.status !== 'active') {
    const err = new Error('Your account has been deactivated');
    err.status = 403;
    err.code = 'ACCOUNT_INACTIVE';
    throw err;
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return {
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role }
  };
}

module.exports = { register, login };
