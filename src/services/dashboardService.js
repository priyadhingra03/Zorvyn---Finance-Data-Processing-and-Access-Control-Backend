'use strict';

const { getDb } = require('../db');

/**
 * Total income, total expense, net balance.
 * Viewers see all records; analysts see their own.
 */
function getSummary(user) {
  const db = getDb();
  const condition = user.role === 'analyst' ? `AND user_id = ${user.id}` : '';

  const totals = db.prepare(`
    SELECT type, ROUND(SUM(amount), 2) AS total
    FROM financial_records
    WHERE deleted_at IS NULL ${condition}
    GROUP BY type
  `).all();

  const income  = totals.find(r => r.type === 'income')?.total  || 0;
  const expense = totals.find(r => r.type === 'expense')?.total || 0;

  return {
    totalIncome:  income,
    totalExpense: expense,
    netBalance:   Math.round((income - expense) * 100) / 100
  };
}

/**
 * Sum of amounts grouped by category.
 */
function getByCategory(user) {
  const db = getDb();
  const condition = user.role === 'analyst' ? `AND user_id = ${user.id}` : '';

  return db.prepare(`
    SELECT category, type, ROUND(SUM(amount), 2) AS total, COUNT(*) AS count
    FROM financial_records
    WHERE deleted_at IS NULL ${condition}
    GROUP BY category, type
    ORDER BY total DESC
  `).all();
}

/**
 * Monthly income and expense totals (last 12 months).
 */
function getMonthlyTrends(user) {
  const db = getDb();
  const condition = user.role === 'analyst' ? `AND user_id = ${user.id}` : '';

  return db.prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      type,
      ROUND(SUM(amount), 2)   AS total,
      COUNT(*) AS count
    FROM financial_records
    WHERE deleted_at IS NULL
      AND date >= date('now', '-12 months')
      ${condition}
    GROUP BY month, type
    ORDER BY month ASC
  `).all();
}

/**
 * Most recent 10 transactions.
 */
function getRecentActivity(user) {
  const db = getDb();
  const condition = user.role === 'analyst' ? `AND r.user_id = ${user.id}` : '';

  return db.prepare(`
    SELECT r.id, r.amount, r.type, r.category, r.date, r.notes,
           u.name AS created_by
    FROM financial_records r
    JOIN users u ON r.user_id = u.id
    WHERE r.deleted_at IS NULL ${condition}
    ORDER BY r.date DESC, r.id DESC
    LIMIT 10
  `).all();
}

module.exports = { getSummary, getByCategory, getMonthlyTrends, getRecentActivity };
