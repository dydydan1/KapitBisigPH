import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthContext } from '../controllers/auth.controller';
import type { Db } from '../db/types';
import { createAuthRouter } from './auth.routes';
import { createCatalogRouter } from './catalog.routes';
import { healthRouter } from './health.routes';
import { createOffersRouter } from './offers.routes';
import { createRequestsRouter } from './requests.routes';

export interface ApiRouterOptions {
  db: Db;
  // Applied to the public data endpoints only. /health is never limited.
  rateLimiter?: RequestHandler;
  // Accounts and sign-in. Left out when they are not configured.
  auth?: AuthContext;
}

// Each feature module registers its router here. Public data endpoints are read-only GETs.
export function createApiRouter({ db, rateLimiter, auth }: ApiRouterOptions): Router {
  const apiRouter = Router();
  apiRouter.use('/health', healthRouter);

  // Mounted first: the listing limiter below applies to every request that reaches it.
  if (auth) {
    apiRouter.use(createAuthRouter(auth));
  }

  const publicData = Router();
  if (rateLimiter) {
    publicData.use(rateLimiter);
  }
  publicData.use(createCatalogRouter(db));
  publicData.use('/requests', createRequestsRouter(db));
  publicData.use('/offers', createOffersRouter(db));
  apiRouter.use(publicData);

  return apiRouter;
}
