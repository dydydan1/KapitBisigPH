import { Router } from 'express';
import { categoriesController, communitiesController } from '../controllers/catalog.controller';
import type { Db } from '../db/types';
import { asyncHandler } from '../middleware/asyncHandler';

export function createCatalogRouter(db: Db): Router {
  const router = Router();
  router.get('/communities', asyncHandler(communitiesController(db)));
  router.get('/categories', asyncHandler(categoriesController(db)));
  return router;
}
