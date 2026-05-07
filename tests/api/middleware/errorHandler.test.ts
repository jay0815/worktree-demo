import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../../src/api/middleware/errorHandler';

const app = express();
app.get('/boom', () => {
  throw new Error('kaboom');
});
app.use(errorHandler);

describe('errorHandler middleware', () => {
  it('returns 500 with system error code', async () => {
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ code: 90001, data: null, message: 'Internal server error' });
  });
});
