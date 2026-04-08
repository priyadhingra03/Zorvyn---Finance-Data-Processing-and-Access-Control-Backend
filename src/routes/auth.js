'use strict';

const router  = require('express').Router();
const authSvc = require('../services/authService');
const { registerRules, loginRules, validate } = require('../validations/authValidation');

// POST /api/auth/register
router.post('/register', registerRules, validate, (req, res, next) => {
  try {
    const user = authSvc.register(req.body);
    res.status(201).json({ success: true, data: user });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', loginRules, validate, (req, res, next) => {
  try {
    const result = authSvc.login(req.body);
    res.json({ success: true, data: result });
  } catch (err) { next(err); }
});

module.exports = router;
