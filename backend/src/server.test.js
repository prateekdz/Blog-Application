const request = require('supertest');

jest.mock('./config/db', () => ({
  checkDbConnection: jest.fn(),
  pool: { query: jest.fn() },
}));

const { checkDbConnection, pool } = require('./config/db');
const app = require('./server');

describe('Blog API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('health endpoint responds successfully', async () => {
    const res = await request(app).get('/healthz');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  test('readiness returns 200 when database is reachable', async () => {
    checkDbConnection.mockResolvedValue(true);
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ready');
  });

  test('readiness returns 503 when database is unavailable', async () => {
    checkDbConnection.mockRejectedValue(new Error('database unavailable'));
    const res = await request(app).get('/readyz');
    expect(res.status).toBe(503);
    expect(res.body.status).toBe('not-ready');
  });

  test('list posts validates database response', async () => {
    pool.query
      .mockResolvedValueOnce([[{ id: 1, title: 'Test post', slug: 'test-post' }]])
      .mockResolvedValueOnce([[{ total: 1 }]]);

    const res = await request(app).get('/api/posts');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  test('protected post creation requires authentication', async () => {
    const res = await request(app).post('/api/posts').send({ title: 'Test', body: 'A sufficiently long test body' });
    expect(res.status).toBe(401);
  });
});
