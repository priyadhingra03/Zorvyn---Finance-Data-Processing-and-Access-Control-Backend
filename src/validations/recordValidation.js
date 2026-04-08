'use strict';

const { body, query, validationResult } = require('express-validator');

const createRecordRules = [
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a positive number'),
  body('type')
    .isIn(['income', 'expense'])
    .withMessage("Type must be 'income' or 'expense'"),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required'),
  body('date')
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date (YYYY-MM-DD)'),
  body('notes')
    .optional()
    .isString()
    .trim(),
];

const updateRecordRules = [
  body('amount')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('Amount must be a positive number'),
  body('type')
    .optional()
    .isIn(['income', 'expense'])
    .withMessage("Type must be 'income' or 'expense'"),
  body('category')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Category cannot be empty'),
  body('date')
    .optional()
    .isISO8601()
    .withMessage('Date must be a valid ISO 8601 date (YYYY-MM-DD)'),
  body('notes')
    .optional()
    .isString()
    .trim(),
];

const listRecordRules = [
  query('type').optional().isIn(['income', 'expense']).withMessage("type must be 'income' or 'expense'"),
  query('category').optional().isString(),
  query('from').optional().isISO8601().withMessage('from must be ISO 8601 date'),
  query('to').optional().isISO8601().withMessage('to must be ISO 8601 date'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Input validation failed',
        details: errors.array().map(e => ({ field: e.path, message: e.msg }))
      }
    });
  }
  next();
}

module.exports = { createRecordRules, updateRecordRules, listRecordRules, validate };
