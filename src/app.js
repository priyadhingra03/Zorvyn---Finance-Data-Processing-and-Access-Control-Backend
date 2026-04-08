'use strict';

require('dotenv').config();

const express      = require('express');
const cors         = require('cors');

const authRoutes      = require('./routes/auth');
const userRoutes      = require('./routes/users');
const recordRoutes    = require('./routes/records');
const dashboardRoutes = require('./routes/dashboard');
const errorHandler    = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  // ────────────── Global Middleware ──────────────
  app.use(cors());
  app.use(express.json());

  // ────────────── Health Check ──────────────
  app.get('/api/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
  });

  // ────────────── Routes ──────────────
  app.use('/api/auth',      authRoutes);
  app.use('/api/users',     userRoutes);
  app.use('/api/records',   recordRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  // ────────────── 404 Handler ──────────────
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` }
    });
  });

  // ────────────── Global Error Handler ──────────────
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
