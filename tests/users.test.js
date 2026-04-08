'use strict';

const { buildApp, teardown, getTokens } = require('./helpers');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';

let request;
let tokens;

beforeEach(async () => {
  request = buildApp();
  tokens = await getTokens(request);
});
afterEach(teardown);

describe('GET /api/users', () => {
  it('admin can list users', async () => {
    const res = await request.get('/api/users')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('viewer cannot list users (403)', async () => {
    const res = await request.get('/api/users')
      .set('Authorization', `Bearer ${tokens.viewer}`);
    expect(res.status).toBe(403);
  });

  it('analyst cannot list users (403)', async () => {
    const res = await request.get('/api/users')
      .set('Authorization', `Bearer ${tokens.analyst}`);
    expect(res.status).toBe(403);
  });

  it('unauthenticated returns 401', async () => {
    const res = await request.get('/api/users');
    expect(res.status).toBe(401);
  });
});

describe('POST /api/users', () => {
  it('admin can create a user with any role', async () => {
    const res = await request.post('/api/users')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ email: 'newanalyst@example.com', password: 'Pass@123', name: 'New Analyst', role: 'analyst' });
    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe('analyst');
  });

  it('returns 409 on duplicate email', async () => {
    const res = await request.post('/api/users')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ email: 'admin@example.com', password: 'Pass@123', name: 'Dup' });
    expect(res.status).toBe(409);
  });
});

describe('PATCH /api/users/:id', () => {
  it('admin can deactivate a user', async () => {
    // Get analyst user ID
    const list = await request.get('/api/users')
      .set('Authorization', `Bearer ${tokens.admin}`);
    const analyst = list.body.data.find(u => u.email === 'analyst@example.com');

    const res = await request.patch(`/api/users/${analyst.id}`)
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ status: 'inactive' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('inactive');
  });

  it('admin cannot update a non-existent user (404)', async () => {
    const res = await request.patch('/api/users/99999')
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ role: 'viewer' });
    expect(res.status).toBe(404);
  });

  it('admin cannot deactivate themselves', async () => {
    const list = await request.get('/api/users')
      .set('Authorization', `Bearer ${tokens.admin}`);
    const admin = list.body.data.find(u => u.email === 'admin@example.com');

    const res = await request.delete(`/api/users/${admin.id}`)
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
  });
});
