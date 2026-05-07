import request from 'supertest';
import { app } from '../../src/app';
import Database from 'better-sqlite3';

beforeAll(() => {
  const db = new Database('todos.db');
  db.exec('DELETE FROM todos');
  db.close();
});

describe('GET /v1/todos', () => {
  it('returns paginated list with envelope', async () => {
    const res = await request(app).get('/v1/todos');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 0, message: 'ok' });
    expect(res.body.data).toHaveProperty('items');
    expect(res.body.data).toHaveProperty('page', 1);
    expect(res.body.data).toHaveProperty('pageSize', 20);
    expect(res.body.data).toHaveProperty('total');
  });
});

describe('GET /v1/todos/:id', () => {
  it('returns todo with envelope', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'test get' });
    const id = createRes.body.data.id;
    const res = await request(app).get(`/v1/todos/${id}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ code: 0, data: { id, title: 'test get' }, message: 'ok' });
    expect(res.body.data.completed).toBe(false);
    expect(res.body.data).toHaveProperty('createdAt');
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).get('/v1/todos/99999');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 10001, data: null, message: 'Todo not found' });
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).get('/v1/todos/abc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});

describe('POST /v1/todos', () => {
  it('creates todo with 201 and envelope', async () => {
    const res = await request(app).post('/v1/todos').send({ title: 'new todo' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ code: 0, message: 'ok' });
    expect(res.body.data).toMatchObject({ title: 'new todo', completed: false });
  });

  it('returns 400 when title is missing', async () => {
    const res = await request(app).post('/v1/todos').send({});
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ code: 10011, data: null, message: 'title is required' });
  });

  it('returns 400 when title is not string', async () => {
    const res = await request(app).post('/v1/todos').send({ title: 123 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10012);
  });
});

describe('PUT /v1/todos/:id', () => {
  it('updates todo with envelope', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'update me' });
    const id = createRes.body.data.id;
    const res = await request(app).put(`/v1/todos/${id}`).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.data.completed).toBe(true);
  });

  it('returns 400 when completed type is wrong', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'type test' });
    const id = createRes.body.data.id;
    const res = await request(app).put(`/v1/todos/${id}`).send({ completed: 'yes' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10013);
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).put('/v1/todos/99999').send({ title: 'ghost' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe(10001);
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).put('/v1/todos/abc').send({ title: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});

describe('DELETE /v1/todos/:id', () => {
  it('returns 204 on success', async () => {
    const createRes = await request(app).post('/v1/todos').send({ title: 'delete me' });
    const id = createRes.body.data.id;
    const res = await request(app).delete(`/v1/todos/${id}`);
    expect(res.status).toBe(204);
    expect(res.body).toEqual({});
  });

  it('returns 404 for non-existent todo', async () => {
    const res = await request(app).delete('/v1/todos/99999');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe(10001);
  });

  it('returns 400 for invalid id', async () => {
    const res = await request(app).delete('/v1/todos/abc');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(10014);
  });
});
