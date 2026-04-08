'use strict';

const router  = require('express').Router();
const { param } = require('express-validator');
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const recordSvc    = require('../services/recordService');
const {
  createRecordRules, updateRecordRules, listRecordRules, validate
} = require('../validations/recordValidation');

router.use(authenticate);

// GET /api/records  — viewer, analyst, admin
router.get('/', listRecordRules, validate, (req, res, next) => {
  try {
    const result = recordSvc.listRecords({
      user:     req.user,
      type:     req.query.type,
      category: req.query.category,
      from:     req.query.from,
      to:       req.query.to,
      page:     req.query.page,
      limit:    req.query.limit,
      search:   req.query.search,
    });
    res.json({ success: true, ...result });
  } catch (err) { next(err); }
});

// GET /api/records/:id — viewer, analyst, admin
router.get('/:id',
  param('id').isInt({ min: 1 }),
  validate,
  (req, res, next) => {
    try {
      const record = recordSvc.getRecordById(Number(req.params.id));
      // Analysts cannot view other people's records
      if (req.user.role === 'analyst' && record.user_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: { code: 'FORBIDDEN', message: 'Analysts can only view their own records' }
        });
      }
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }
);

// POST /api/records — analyst, admin
router.post('/', authorize('analyst', 'admin'), createRecordRules, validate, (req, res, next) => {
  try {
    const record = recordSvc.createRecord({ ...req.body, user_id: req.user.id });
    res.status(201).json({ success: true, data: record });
  } catch (err) { next(err); }
});

// PUT /api/records/:id — analyst (own), admin (any)
router.put('/:id',
  authorize('analyst', 'admin'),
  param('id').isInt({ min: 1 }),
  updateRecordRules,
  validate,
  (req, res, next) => {
    try {
      const record = recordSvc.updateRecord(Number(req.params.id), req.user, req.body);
      res.json({ success: true, data: record });
    } catch (err) { next(err); }
  }
);

// DELETE /api/records/:id — admin only (soft delete)
router.delete('/:id',
  authorize('admin'),
  param('id').isInt({ min: 1 }),
  validate,
  (req, res, next) => {
    try {
      const result = recordSvc.deleteRecord(Number(req.params.id));
      res.json({ success: true, data: result });
    } catch (err) { next(err); }
  }
);

module.exports = router;
