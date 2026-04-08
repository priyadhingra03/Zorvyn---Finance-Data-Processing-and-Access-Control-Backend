'use strict';

/**
 * Global error handler — must be registered LAST in Express.
 * Converts all thrown errors to a consistent JSON format.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[Error]', err.message);

  // express-validator errors are forwarded as-is from validationResult
  if (err.type === 'validation') {
    return res.status(422).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: err.message, details: err.details }
    });
  }

  const status = err.status || err.statusCode || 500;
  const code   = err.code   || 'INTERNAL_ERROR';
  const message = err.message || 'An unexpected error occurred';

  res.status(status).json({
    success: false,
    error: { code, message }
  });
}

module.exports = errorHandler;
