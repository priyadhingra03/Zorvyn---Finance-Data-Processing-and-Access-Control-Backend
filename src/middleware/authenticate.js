'use strict';

const { verifyToken } = require('../auth/jwt');
const { getDb } = require('../db');

/**
 * Middleware: validates Bearer JWT and attaches req.user.
 */
function authenticate(req, res, next) {
  const header = req.headers['authorization'];
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Missing or malformed Authorization header' }
    });
  }

  const token = header.slice(7);
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({
      success: false,
      error: { code: 'INVALID_TOKEN', message: 'Token is invalid or expired' }
    });
  }

  // Load fresh user from DB to catch status/role changes
  const db = getDb();
  const user = db.prepare('SELECT id, email, name, role, status FROM users WHERE id = ?').get(payload.id);

  if (!user) {
    return res.status(401).json({
      success: false,
      error: { code: 'USER_NOT_FOUND', message: 'Token subject no longer exists' }
    });
  }

  if (user.status !== 'active') {
    return res.status(403).json({
      success: false,
      error: { code: 'ACCOUNT_INACTIVE', message: 'Your account has been deactivated' }
    });
  }

  req.user = user;
  next();
}

module.exports = authenticate;
