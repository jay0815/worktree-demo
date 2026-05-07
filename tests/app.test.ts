import request from 'supertest';
import { app } from '../src/app';

describe('app middleware chain', () => {
  it('redirects old /todos to /v1/todos', async () => {
    const res = await request(app).get('/todos').redirects(0);
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/v1/todos');
  });

  it('redirects old /todos/42 to /v1/todos/42', async () => {
    const res = await request(app).get('/todos/42').redirects(0);
    expect(res.status).toBe(301);
    expect(res.headers.location).toBe('/v1/todos/42');
  });

  it('returns 404 for unknown routes with envelope', async () => {
    const res = await request(app).get('/unknown');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 90002, data: null, message: 'Route not found' });
  });

  it('includes X-Request-Id on 404', async () => {
    const res = await request(app).get('/unknown');
    expect(res.headers['x-request-id']).toBeDefined();
  });
});
