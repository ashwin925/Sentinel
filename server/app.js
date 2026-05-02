import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { createRouter } from './routes.js';
import { JsonStore } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createApp({ serveStatic = false, apiAtRoot = false } = {}) {
  const app = express();
  const store = new JsonStore();
  await store.init();

  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false
  }));
  app.use(compression());
  app.use(cors({
    origin: process.env.NODE_ENV === 'production' ? false : (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  }));
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  const apiRouter = createRouter(store);
  app.use('/api', apiRouter);
  if (apiAtRoot) app.use('/', apiRouter);

  if (serveStatic) {
    const distPath = path.join(__dirname, '..', 'dist');
    app.use(express.static(distPath, { maxAge: '1h', etag: true }));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} was not found` });
  });

  app.use((error, _req, res, _next) => {
    if (error instanceof ZodError) {
      return res.status(400).json({ error: 'Validation failed', issues: error.issues });
    }
    console.error(error);
    res.status(500).json({ error: 'Unexpected server error' });
  });

  return app;
}
