'use strict';

const router       = require('express').Router();
const authenticate = require('../middleware/authenticate');
const dashSvc      = require('../services/dashboardService');

// All dashboard routes require authentication
// Viewers, analysts, and admins may all access dashboards
router.use(authenticate);

// GET /api/dashboard/summary
router.get('/summary', (req, res, next) => {
  try {
    res.json({ success: true, data: dashSvc.getSummary(req.user) });
  } catch (err) { next(err); }
});

// GET /api/dashboard/by-category
router.get('/by-category', (req, res, next) => {
  try {
    res.json({ success: true, data: dashSvc.getByCategory(req.user) });
  } catch (err) { next(err); }
});

// GET /api/dashboard/trends  (monthly, last 12 months)
router.get('/trends', (req, res, next) => {
  try {
    res.json({ success: true, data: dashSvc.getMonthlyTrends(req.user) });
  } catch (err) { next(err); }
});

// GET /api/dashboard/recent  (last 10 transactions)
router.get('/recent', (req, res, next) => {
  try {
    res.json({ success: true, data: dashSvc.getRecentActivity(req.user) });
  } catch (err) { next(err); }
});

module.exports = router;
