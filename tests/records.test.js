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
    .send({
      amount: 1000,
      type: 'income',
      category: 'Salary',
      date: '2026-04-01',
      notes: 'Test record',
      ...overrides
    });
}

describe('GET /api/records', () => {
  it('viewer can list records', async () => {
    const res = await request.get('/api/records')
      .set('Authorization', `Bearer ${tokens.viewer}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('analyst can list records', async () => {
    const res = await request.get('/api/records')
      .set('Authorization', `Bearer ${tokens.analyst}`);
    expect(res.status).toBe(200);
  });

  it('filters by type', async () => {
    await createRecord(tokens.admin, { type: 'income' });
    await createRecord(tokens.admin, { type: 'expense', category: 'Food' });
    const res = await request.get('/api/records?type=income')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every(r => r.type === 'income')).toBe(true);
  });

  it('filters by category (partial match)', async () => {
    await createRecord(tokens.admin, { category: 'Grocery' });
    const res = await request.get('/api/records?category=Groc')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.some(r => r.category === 'Grocery')).toBe(true);
  });

  it('filters by date range', async () => {
    await createRecord(tokens.admin, { date: '2026-01-15' });
    await createRecord(tokens.admin, { date: '2026-03-01' });
    const res = await request.get('/api/records?from=2026-01-01&to=2026-01-31')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.every(r => r.date >= '2026-01-01' && r.date <= '2026-01-31')).toBe(true);
  });

  it('paginates results', async () => {
    for (let i = 0; i < 5; i++) {
      await createRecord(tokens.admin, { amount: 100 + i });
    }
    const res = await request.get('/api/records?page=1&limit=2')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.pagination.limit).toBe(2);
    expect(res.body.pagination.total).toBeGreaterThanOrEqual(5);
  });

  it('returns 422 for invalid type filter', async () => {
    const res = await request.get('/api/records?type=invalid')
      .set('Authorization', `Bearer ${tokens.viewer}`);
    expect(res.status).toBe(422);
  });
});

describe('POST /api/records', () => {
  it('analyst can create a record', async () => {
    const res = await createRecord(tokens.analyst);
    expect(res.status).toBe(201);
    expect(res.body.data.category).toBe('Salary');
  });

  it('admin can create a record', async () => {
    const res = await createRecord(tokens.admin);
    expect(res.status).toBe(201);
  });

  it('viewer cannot create a record (403)', async () => {
    const res = await createRecord(tokens.viewer);
    expect(res.status).toBe(403);
  });

  it('returns 422 for non-positive amount', async () => {
    const res = await createRecord(tokens.admin, { amount: -500 });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid type', async () => {
    const res = await createRecord(tokens.admin, { type: 'profit' });
    expect(res.status).toBe(422);
  });

  it('returns 422 for invalid date', async () => {
    const res = await createRecord(tokens.admin, { date: 'not-a-date' });
    expect(res.status).toBe(422);
  });
});

describe('PUT /api/records/:id', () => {
  let adminRecordId;
  let analystRecordId;

  beforeEach(async () => {
    const r1 = await createRecord(tokens.admin, { notes: 'admin record' });
    adminRecordId = r1.body.data.id;
    const r2 = await createRecord(tokens.analyst, { notes: 'analyst record' });
    analystRecordId = r2.body.data.id;
  });

  it('admin can update any record', async () => {
    const res = await request.put(`/api/records/${adminRecordId}`)
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ amount: 2000 });
    expect(res.status).toBe(200);
    expect(res.body.data.amount).toBe(2000);
  });

  it('analyst can update their own record', async () => {
    const res = await request.put(`/api/records/${analystRecordId}`)
      .set('Authorization', `Bearer ${tokens.analyst}`)
      .send({ notes: 'updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.notes).toBe('updated');
  });

  it("analyst cannot update admin's record (403)", async () => {
    const res = await request.put(`/api/records/${adminRecordId}`)
      .set('Authorization', `Bearer ${tokens.analyst}`)
      .send({ amount: 999 });
    expect(res.status).toBe(403);
  });

  it('viewer cannot update any record (403)', async () => {
    const res = await request.put(`/api/records/${adminRecordId}`)
      .set('Authorization', `Bearer ${tokens.viewer}`)
      .send({ amount: 999 });
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/records/:id', () => {
  let recordId;

  beforeEach(async () => {
    const r = await createRecord(tokens.admin);
    recordId = r.body.data.id;
  });

  it('admin can soft-delete a record', async () => {
    const del = await request.delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(del.status).toBe(200);

    // Record should no longer appear in list
    const list = await request.get('/api/records')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(list.body.data.find(r => r.id === recordId)).toBeUndefined();
  });

  it('analyst cannot delete a record (403)', async () => {
    const res = await request.delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${tokens.analyst}`);
    expect(res.status).toBe(403);
  });

  it('viewer cannot delete a record (403)', async () => {
    const res = await request.delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${tokens.viewer}`);
    expect(res.status).toBe(403);
  });

  it('deleting non-existent record returns 404', async () => {
    const res = await request.delete('/api/records/99999')
      .set('Authorization', `Bearer ${tokens.admin}`);
    expect(res.status).toBe(404);
  });
});
