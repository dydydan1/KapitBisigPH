import { Router } from 'express';
import { getRequestController, listRequestsController } from '../controllers/requests.controller';
import type { Db } from '../db/types';
import { asyncHandler } from '../middleware/asyncHandler';

export function createRequestsRouter(db: Db): Router {
  const router = Router();
  router.get('/', asyncHandler(listRequestsController(db)));
  router.get('/:id', asyncHandler(getRequestController(db)));
  return router;
}
