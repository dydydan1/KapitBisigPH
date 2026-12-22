import express from 'express';
import type { Express } from 'express';
import { DEFAULT_RATE_LIMIT } from './config/rateLimit';
import type { RateLimitConfig } from './config/rateLimit';
import { unconfiguredDb } from './db/pool';
import type { AuthContext } from './controllers/auth.controller';
import type { AuthDb, Db } from './db/types';
import type { AuthSecrets } from './config/auth';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { createRateLimiter } from './middleware/rateLimiter';
import { requestLogger } from './middleware/requestLogger';
import { createApiRouter } from './routes';

export interface AppOptions {
  // Tests turn request logging off to keep output readable.
  enableRequestLogging?: boolean;
  // The read-only database. Without it, data endpoints fail with a generic 500.
  db?: Db;
  // Rate limit for public data endpoints. false turns it off (tests only).
  rateLimit?: RateLimitConfig | false;
  // Accounts and sign-in. Without it those endpoints are not mounted.
  auth?: AuthSecrets & { db: AuthDb; now?: () => number };
  // How many proxies to believe for the client address. 0 ignores proxy headers.
  trustProxyHops?: number;
}

export const API_BASE_PATH = '/api/v1';

export function createApp(options: AppOptions = {}): Express {
  const app = express();
  const { enableRequestLogging = true, db = unconfiguredDb, rateLimit = DEFAULT_RATE_LIMIT, trustProxyHops = 0 } = options;
  const auth: AuthContext | undefined = options.auth && { now: Date.now, ...options.auth };

  app.disable('x-powered-by');
  if (trustProxyHops > 0) {
    app.set('trust proxy', trustProxyHops);
  }
  if (enableRequestLogging) {
    app.use(requestLogger);
  }
  app.use(express.json({ limit: '100kb' }));

  app.use(
    API_BASE_PATH,
    createApiRouter({ db, auth, rateLimiter: rateLimit === false ? undefined : createRateLimiter(rateLimit) })
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
