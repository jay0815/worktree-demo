import express from 'express';
import { requestIdMiddleware } from './api/middleware/requestId';
import { todoRouter } from './routes/todos';
import { errorHandler } from './api/middleware/errorHandler';
import { fail } from './api/envelope';
import { ROUTE_NOT_FOUND } from './api/errors';

export const app = express();

app.use(requestIdMiddleware);
app.use(express.json());
app.use('/v1/todos', todoRouter);
app.use('/todos', (req, res) => {
  const path = req.url === '/' ? '' : req.url;
  res.redirect(301, `/v1/todos${path}`);
});
app.use((_req, res) =>
  res.status(ROUTE_NOT_FOUND.http).json(fail(ROUTE_NOT_FOUND.code, 'Route not found')));
app.use(errorHandler);
