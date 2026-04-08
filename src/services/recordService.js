'use strict';

const { getDb } = require('../db');

const DEFAULT_PAGE  = 1;
const DEFAULT_LIMIT = 20;

/**
 * List financial records with optional filters and pagination.
 * Analysts see only their own records; admins/viewers see all.
 */
function listRecords({ user, type, category, from, to, page, limit, search }) {
  const db = getDb();

  page  = parseInt(page)  || DEFAULT_PAGE;
  limit = parseInt(limit) || DEFAULT_LIMIT;
  const offset = (page - 1) * limit;

  const conditions = ['r.deleted_at IS NULL'];
  const params     = [];

  // Analysts can only see their own records
  if (user.role === 'analyst') {
    conditions.push('r.user_id = ?');
    params.push(user.id);
  }

  if (type)     { conditions.push("r.type = ?");          params.push(type); }
  if (category) { conditions.push("r.category LIKE ?");   params.push(`%${category}%`); }
  if (from)     { conditions.push("r.date >= ?");          params.push(from); }
  if (to)       { conditions.push("r.date <= ?");          params.push(to); }
  if (search)   { conditions.push("(r.notes LIKE ? OR r.category LIKE ?)"); params.push(`%${search}%`, `%${search}%`); }

  const where = conditions.join(' AND ');

  const total = db.prepare(
    `SELECT COUNT(*) AS count FROM financial_records r WHERE ${where}`
  ).get(...params).count;

  const rows = db.prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
           r.created_at, r.updated_at,
           u.id AS user_id, u.name AS created_by
    FROM financial_records r
    JOIN users u ON r.user_id = u.id
    WHERE ${where}
    ORDER BY r.date DESC, r.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  return {
    data: rows,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
  };
}

function getRecordById(id) {
  const db = getDb();
  const record = db.prepare(`
    SELECT r.*, u.name AS created_by
    FROM financial_records r
    JOIN users u ON r.user_id = u.id
    WHERE r.id = ? AND r.deleted_at IS NULL
  `).get(id);

  if (!record) {
    const err = new Error('Financial record not found');
    err.status = 404; err.code = 'NOT_FOUND';
    throw err;
  }
  return record;
}

function createRecord({ user_id, amount, type, category, date, notes }) {
  const db = getDb();
  const result = db.prepare(`
    INSERT INTO financial_records (user_id, amount, type, category, date, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(user_id, amount, type, category, date, notes || null);

  return getRecordById(result.lastInsertRowid);
}

/**
 * Analysts can only update their own records; admins can update any.
 */
function updateRecord(id, user, { amount, type, category, date, notes }) {
  const db = getDb();
  const record = getRecordById(id); // throws 404 if missing/deleted

  if (user.role === 'analyst' && record.user_id !== user.id) {
    const err = new Error('Analysts can only update their own records');
    err.status = 403; err.code = 'FORBIDDEN';
    throw err;
  }

  const fields = [];
  const params = [];
  if (amount   !== undefined) { fields.push('amount = ?');   params.push(amount); }
  if (type     !== undefined) { fields.push('type = ?');     params.push(type); }
  if (category !== undefined) { fields.push('category = ?'); params.push(category); }
  if (date     !== undefined) { fields.push('date = ?');     params.push(date); }
  if (notes    !== undefined) { fields.push('notes = ?');    params.push(notes); }

  if (fields.length === 0) {
    const err = new Error('No updatable fields provided');
    err.status = 400; err.code = 'BAD_REQUEST';
    throw err;
  }

  fields.push("updated_at = datetime('now')");
  params.push(id);
  db.prepare(`UPDATE financial_records SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  return getRecordById(id);
}

/**
 * Soft-delete a record (admin only, enforced in route-level authorize).
 */
function deleteRecord(id) {
  getRecordById(id); // throws 404 if missing/already deleted
  const db = getDb();
  db.prepare("UPDATE financial_records SET deleted_at = datetime('now') WHERE id = ?").run(id);
  return { message: 'Record deleted successfully' };
}

module.exports = { listRecords, getRecordById, createRecord, updateRecord, deleteRecord };
