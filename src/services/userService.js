'use strict';

const bcrypt = require('bcryptjs');
const { getDb } = require('../db');

const VALID_ROLES   = ['viewer', 'analyst', 'admin'];
const VALID_STATUSES = ['active', 'inactive'];

function listUsers() {
  const db = getDb();
  return db.prepare(
    'SELECT id, email, name, role, status, created_at FROM users ORDER BY id'
  ).all();
}

function getUserById(id) {
  const db = getDb();
  const user = db.prepare(
    'SELECT id, email, name, role, status, created_at FROM users WHERE id = ?'
  ).get(id);
  if (!user) {
    const err = new Error('User not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return user;
}

function createUser({ email, password, name, role = 'viewer' }) {
  const db = getDb();

  if (!VALID_ROLES.includes(role)) {
    const err = new Error(`Role must be one of: ${VALID_ROLES.join(', ')}`);
    err.status = 422;
    err.code = 'VALIDATION_ERROR';
    throw err;
  }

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
    VALUES (?, ?, ?, ?, 'active')
  `).run(email, hash, name, role);

  return getUserById(result.lastInsertRowid);
}

function updateUser(id, { role, status, name }) {
  const db = getDb();
  getUserById(id); // throws 404 if not found

  if (role !== undefined && !VALID_ROLES.includes(role)) {
    const err = new Error(`Role must be one of: ${VALID_ROLES.join(', ')}`);
    err.status = 422; err.code = 'VALIDATION_ERROR';
    throw err;
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    const err = new Error(`Status must be one of: ${VALID_STATUSES.join(', ')}`);
    err.status = 422; err.code = 'VALIDATION_ERROR';
    throw err;
  }

  const fields = [];
  const params = [];
  if (role   !== undefined) { fields.push('role = ?');   params.push(role); }
  if (status !== undefined) { fields.push('status = ?'); params.push(status); }
  if (name   !== undefined) { fields.push('name = ?');   params.push(name); }

  if (fields.length === 0) {
    const err = new Error('No updatable fields provided');
    err.status = 400; err.code = 'BAD_REQUEST';
    throw err;
  }

  params.push(id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  return getUserById(id);
}

function deleteUser(id, requestingUserId) {
  const db = getDb();
  if (id === requestingUserId) {
    const err = new Error('You cannot deactivate your own account');
    err.status = 400; err.code = 'BAD_REQUEST';
    throw err;
  }
  getUserById(id); // throws 404 if not found
  db.prepare("UPDATE users SET status = 'inactive' WHERE id = ?").run(id);
  return { message: 'User deactivated successfully' };
}

module.exports = { listUsers, getUserById, createUser, updateUser, deleteUser };
