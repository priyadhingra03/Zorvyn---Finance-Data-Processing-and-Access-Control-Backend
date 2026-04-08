'use strict';

const { buildApp, teardown } = require('./helpers');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';

let request;

beforeEach(() => { request = buildApp(); });
afterEach(teardown);

describe('POST /api/auth/register', () => {
  it('registers a new viewer user', async () => {
    const res = await request.post('/api/auth/register')
      .send({ email: 'new@example.com', password: 'Pass@123', name: 'New User' });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role).toBe('viewer');
  });

  it('returns 409 for duplicate email', async () => {
    await request.post('/api/auth/register')
      .send({ email: 'dup@example.com', password: 'Pass@123', name: 'User' });
    const res = await request.post('/api/auth/register')
      .send({ email: 'dup@example.com', password: 'Pass@123', name: 'User2' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_CONFLICT');
  });

  it('returns 422 for invalid email', async () => {
    const res = await request.post('/api/auth/register')
      .send({ email: 'not-an-email', password: 'Pass@123', name: 'User' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for short password', async () => {
    const res = await request.post('/api/auth/register')
      .send({ email: 'ok@example.com', password: '123', name: 'User' });
    expect(res.status).toBe(422);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request.post('/api/auth/register')
      .send({ email: 'alice@example.com', password: 'Pass@123', name: 'Alice' });
  });

  it('returns a JWT on valid credentials', async () => {
    const res = await request.post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Pass@123' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user.email).toBe('alice@example.com');
  });

  it('returns 401 for wrong password', async () => {
    const res = await request.post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrongpassword' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns 401 for unknown email', async () => {
    const res = await request.post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'Pass@123' });
    expect(res.status).toBe(401);
  });

  it('returns 401 with no Authorization header on protected route', async () => {
    const res = await request.get('/api/records');
    expect(res.status).toBe(401);
  });
});
