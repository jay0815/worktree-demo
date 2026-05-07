import express from 'express';
import todoRoutes from './routes/todo.routes';
import { errorHandler, notFound } from './middlewares/error.middleware';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => {
    res.json({ success: true, data: { status: 'ok' }, message: 'success' });
  });

  app.use('/api/todos', todoRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
