import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { Db } from '../db/types';
import { createCatalogRouter } from './catalog.routes';
import { healthRouter } from './health.routes';
import { createOffersRouter } from './offers.routes';
import { createRequestsRouter } from './requests.routes';

export interface ApiRouterOptions {
  db: Db;
  // Applied to the public data endpoints only. /health is never limited.
  rateLimiter?: RequestHandler;
}

// Each feature module registers its router here. All data endpoints are read-only GETs.
export function createApiRouter({ db, rateLimiter }: ApiRouterOptions): Router {
  const apiRouter = Router();
  apiRouter.use('/health', healthRouter);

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
