'use strict';

/**
 * Shared test helper: creates an app instance + seeds 3 users (viewer, analyst, admin).
 * Each test file calls setupTestDb() before tests and teardown() after.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';

const supertest  = require('supertest');
const { resetDb } = require('../src/db');
const createApp  = require('../src/app');

function buildApp() {
  return supertest(createApp());
}

function teardown() {
  resetDb();
}

/**
 * Returns tokens for seeded users by logging in.
 */
async function getTokens(request) {
  // Admin is auto-seeded in db/index.js
  const adminLogin = await request.post('/api/auth/login')
    .send({ email: 'admin@example.com', password: 'Admin@123' });
  const adminToken = adminLogin.body.data.token;

  // Create analyst user via admin
  await request.post('/api/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ email: 'analyst@example.com', password: 'Pass@123', name: 'Ana Lyst', role: 'analyst' });

  // Create viewer user via admin
  await request.post('/api/users')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ email: 'viewer@example.com', password: 'Pass@123', name: 'Vic Ewer', role: 'viewer' });

  const analystLogin = await request.post('/api/auth/login')
    .send({ email: 'analyst@example.com', password: 'Pass@123' });

  const viewerLogin = await request.post('/api/auth/login')
    .send({ email: 'viewer@example.com', password: 'Pass@123' });

  return {
    admin:   adminToken,
    analyst: analystLogin.body.data.token,
    viewer:  viewerLogin.body.data.token,
  };
}

module.exports = { buildApp, teardown, getTokens };
