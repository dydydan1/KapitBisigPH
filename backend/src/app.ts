import express from 'express';
import type { Express } from 'express';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { requestLogger } from './middleware/requestLogger';
import { apiRouter } from './routes';

export interface AppOptions {
  // Tests turn request logging off to keep output readable.
  enableRequestLogging?: boolean;
}

export const API_BASE_PATH = '/api/v1';

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const { enableRequestLogging = true } = options;

  app.disable('x-powered-by');
  if (enableRequestLogging) {
    app.use(requestLogger);
  }
  app.use(express.json({ limit: '100kb' }));

  app.use(API_BASE_PATH, apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
