import { Router } from 'express';
import { getOfferController, listOffersController } from '../controllers/offers.controller';
import type { Db } from '../db/types';
import { asyncHandler } from '../middleware/asyncHandler';

export function createOffersRouter(db: Db): Router {
  const router = Router();
  router.get('/', asyncHandler(listOffersController(db)));
  router.get('/:id', asyncHandler(getOfferController(db)));
  return router;
}
