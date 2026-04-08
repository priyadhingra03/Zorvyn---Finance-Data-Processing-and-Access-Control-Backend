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

async function createRecord(token, overrides = {}) {
  return request.post('/api/records')
    .set('Authorization', `Bearer ${token}`)
    .send({ amount: 1000, type: 'income', category: 'Salary', date: '2026-04-01', ...overrides });
}

describe('GET /api/dashboard/summary', () => {
  it('returns zeros when no records exist', async () => {
    const res = await request.get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.totalIncome).toBe(0);
    expect(res.body.data.totalExpense).toBe(0);
    expect(res.body.data.netBalance).toBe(0);
  });

  it('correctly sums income and expense', async () => {
    await createRecord(tokens.admin, { amount: 5000, type: 'income', category: 'Salary' });
    await createRecord(tokens.admin, { amount: 1500, type: 'expense', category: 'Rent' });
    await createRecord(tokens.admin, { amount: 2000, type: 'income', category: 'Freelance' });

    const res = await request.get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.totalIncome).toBe(7000);
    expect(res.body.data.totalExpense).toBe(1500);
    expect(res.body.data.netBalance).toBe(5500);
  });

  it('viewer can access summary', async () => {
    const res = await request.get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokens.viewer}`);
    expect(res.status).toBe(200);
  });

  it('returns 401 without token', async () => {
    const res = await request.get('/api/dashboard/summary');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/dashboard/by-category', () => {
  it('groups records by category and type', async () => {
    await createRecord(tokens.admin, { amount: 3000, type: 'income', category: 'Salary' });
    await createRecord(tokens.admin, { amount: 2000, type: 'income', category: 'Salary' });
    await createRecord(tokens.admin, { amount: 800,  type: 'expense', category: 'Food' });

    const res = await request.get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    const salaryIncome = res.body.data.find(r => r.category === 'Salary' && r.type === 'income');
    expect(salaryIncome.total).toBe(5000);
    expect(salaryIncome.count).toBe(2);
  });
});

describe('GET /api/dashboard/trends', () => {
  it('returns monthly breakdown', async () => {
    await createRecord(tokens.admin, { amount: 4000, type: 'income', date: '2026-03-15' });
    await createRecord(tokens.admin, { amount: 1000, type: 'expense', date: '2026-03-20' });

    const res = await request.get('/api/dashboard/trends')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    const march = res.body.data.find(r => r.month === '2026-03' && r.type === 'income');
    expect(march).toBeDefined();
    expect(march.total).toBe(4000);
  });
});

describe('GET /api/dashboard/recent', () => {
  it('returns at most 10 recent records', async () => {
    for (let i = 0; i < 12; i++) {
      await createRecord(tokens.admin, { amount: 100 + i, date: '2026-04-01' });
    }
    const res = await request.get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(10);
  });
});
