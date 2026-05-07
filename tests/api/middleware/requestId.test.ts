import express from 'express';
import request from 'supertest';
import { requestIdMiddleware } from '../../../src/api/middleware/requestId';

const app = express();
app.use(requestIdMiddleware);
app.get('/test', (_req, res) => {
  res.json({ ok: true });
});

describe('requestId middleware', () => {
  it('generates X-Request-Id when not provided', async () => {
    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
    const id = res.headers['x-request-id'];
    expect(id).toBeDefined();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('passes through client-provided X-Request-Id', async () => {
    const res = await request(app).get('/test').set('X-Request-Id', 'client-id-123');
    expect(res.headers['x-request-id']).toBe('client-id-123');
  });
});
