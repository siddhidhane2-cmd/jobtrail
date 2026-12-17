const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Application = require('../src/models/Application');

let mongod;
const valid = { company: 'Acme', role: 'Backend Developer', status: 'applied' };

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});
afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});
beforeEach(() => Application.deleteMany({}));

describe('POST /api/applications', () => {
  it('creates an application and stores it in MongoDB', async () => {
    const res = await request(app).post('/api/applications').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.company).toBe('Acme');
    expect(await Application.countDocuments()).toBe(1);
  });
  it('rejects missing required fields with field-level errors', async () => {
    const res = await request(app).post('/api/applications').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['company', 'role']));
  });
  it('rejects an invalid status', async () => {
    const res = await request(app).post('/api/applications').send({ ...valid, status: 'ghosted' });
    expect(res.status).toBe(400);
  });
  it('rejects a negative salary and a bad URL', async () => {
    const res = await request(app).post('/api/applications').send({ ...valid, salary: -5, jobUrl: 'nope' });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveLength(2);
  });
  it('ignores unknown fields', async () => {
    const res = await request(app).post('/api/applications').send({ ...valid, isAdmin: true });
    expect(res.status).toBe(201);
    expect(res.body.isAdmin).toBeUndefined();
  });
  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/api/applications').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});

describe('GET /api/applications', () => {
  beforeEach(() => Application.create([
    { company: 'Acme', role: 'Backend Developer', status: 'applied' },
    { company: 'Globex', role: 'React Developer', status: 'interview' },
    { company: 'Initech', role: 'QA Engineer', status: 'applied' },
  ]));

  it('lists with pagination metadata', async () => {
    const res = await request(app).get('/api/applications?limit=2');
    expect(res.body.items).toHaveLength(2);
    expect(res.body).toMatchObject({ total: 3, pages: 2, page: 1 });
  });
  it('filters by status', async () => {
    const res = await request(app).get('/api/applications?status=interview');
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].company).toBe('Globex');
  });
  it('searches company and role, case-insensitively', async () => {
    const res = await request(app).get('/api/applications?search=react');
    expect(res.body.total).toBe(1);
  });
  it('treats regex characters in search as plain text', async () => {
    const res = await request(app).get('/api/applications?search=.*');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });
  it('rejects an invalid status filter', async () => {
    expect((await request(app).get('/api/applications?status=x')).status).toBe(400);
  });
});

describe('GET /api/applications with sort=salary_desc', () => {
  beforeEach(async () => {
    await Application.create([
      { company: 'A', role: 'R1', status: 'applied', salary: 5000 },
      { company: 'B', role: 'R2', status: 'applied', salary: 9000 },
      { company: 'C', role: 'R3', status: 'applied', salary: null },
    ]);
  });

  it('orders items by salary descending', async () => {
    const res = await request(app).get('/api/applications?sort=salary_desc');
    expect(res.status).toBe(200);
    expect(res.body.items.map((x) => x.company)).toEqual(['B', 'A', 'C']);
  });
  it('rejects an invalid sort value', async () => {
    expect((await request(app).get('/api/applications?sort=bogus')).status).toBe(400);
  });
});

describe('GET /api/applications/stats', () => {
  it('counts every status, including empty ones', async () => {
    await Application.create([{ company: 'A', role: 'R', status: 'offer' }, { company: 'B', role: 'R', status: 'offer' }]);
    const res = await request(app).get('/api/applications/stats');
    expect(res.body.total).toBe(2);
    expect(res.body.byStatus).toMatchObject({ offer: 2, wishlist: 0, rejected: 0 });
  });
});

describe('GET / PUT / DELETE /api/applications/:id', () => {
  it('returns 400 for a malformed id', async () => {
    expect((await request(app).get('/api/applications/123')).status).toBe(400);
  });
  it('returns 404 for a well-formed id that does not exist', async () => {
    const id = new mongoose.Types.ObjectId();
    expect((await request(app).get(`/api/applications/${id}`)).status).toBe(404);
    expect((await request(app).put(`/api/applications/${id}`).send({ status: 'offer' })).status).toBe(404);
    expect((await request(app).delete(`/api/applications/${id}`)).status).toBe(404);
  });
  it('updates only the supplied fields', async () => {
    const doc = await Application.create(valid);
    const res = await request(app).put(`/api/applications/${doc._id}`).send({ status: 'offer' });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'offer', company: 'Acme' });
  });
  it('rejects an invalid update', async () => {
    const doc = await Application.create(valid);
    const res = await request(app).put(`/api/applications/${doc._id}`).send({ company: '' });
    expect(res.status).toBe(400);
  });
  it('deletes an application', async () => {
    const doc = await Application.create(valid);
    expect((await request(app).delete(`/api/applications/${doc._id}`)).status).toBe(204);
    expect(await Application.countDocuments()).toBe(0);
  });
});

describe('misc', () => {
  it('health check works', async () => {
    expect((await request(app).get('/api/health')).body.status).toBe('ok');
  });
  it('unknown routes return JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });
});
