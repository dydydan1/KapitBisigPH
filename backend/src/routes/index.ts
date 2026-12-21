import { Router } from 'express';
import { healthRouter } from './health.routes';

// Each feature module registers its router here. Only health exists in Phase 1.
export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
