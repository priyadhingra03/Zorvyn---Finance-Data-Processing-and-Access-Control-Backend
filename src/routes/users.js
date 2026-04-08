'use strict';

const router      = require('express').Router();
const { body, param, validationResult } = require('express-validator');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const userSvc      = require('../services/userService');

// All user routes require authentication + admin role
router.use(authenticate, authorize('admin'));

function validateInput(req, res, next) {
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

// GET /api/users
router.get('/', (req, res, next) => {
  try {
    res.json({ success: true, data: userSvc.listUsers() });
  } catch (err) { next(err); }
});

// GET /api/users/:id
router.get('/:id',
  param('id').isInt({ min: 1 }),
  validateInput,
  (req, res, next) => {
    try {
      res.json({ success: true, data: userSvc.getUserById(Number(req.params.id)) });
    } catch (err) { next(err); }
  }
);

// POST /api/users
router.post('/',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('name').trim().notEmpty(),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']),
  ],
  validateInput,
  (req, res, next) => {
    try {
      const user = userSvc.createUser(req.body);
      res.status(201).json({ success: true, data: user });
    } catch (err) { next(err); }
  }
);

// PATCH /api/users/:id
router.patch('/:id',
  [
    param('id').isInt({ min: 1 }),
    body('role').optional().isIn(['viewer', 'analyst', 'admin']),
    body('status').optional().isIn(['active', 'inactive']),
    body('name').optional().trim().notEmpty(),
  ],
  validateInput,
  (req, res, next) => {
    try {
      const user = userSvc.updateUser(Number(req.params.id), req.body);
      res.json({ success: true, data: user });
    } catch (err) { next(err); }
  }
);

// DELETE /api/users/:id  (soft deactivation)
router.delete('/:id',
  param('id').isInt({ min: 1 }),
  validateInput,
  (req, res, next) => {
    try {
      const result = userSvc.deleteUser(Number(req.params.id), req.user.id);
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

module.exports = router;
