import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthContext } from '../controllers/auth.controller';
import {
  eligibleOffersController,
  matchActionController,
  matchDetailController,
  matchListController,
  submitMatchController
} from '../controllers/matches.controller';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAttemptLimiter } from '../middleware/attemptLimiter';
import { MATCH_ACTIONS } from '../services/matches.service';

// Offers of help and handovers. Same session, Origin and CSRF checks as listings.
export function createMatchRouter(
  context: AuthContext,
  { read, write }: { read: RequestHandler[]; write: RequestHandler[] }
): Router {
  const router = Router();
  const submitLimiter = createAttemptLimiter(20, 60 * 60_000, context.now);

  router.get('/matches', read, asyncHandler(matchListController(context)));
  router.post('/matches', write, asyncHandler(submitMatchController(context, submitLimiter)));
  router.get('/matches/eligible/:requestId', read, asyncHandler(eligibleOffersController(context)));
  router.get('/matches/:id', read, asyncHandler(matchDetailController(context)));
  router.post(`/matches/:id/:action(${MATCH_ACTIONS.join('|')})`, write, asyncHandler(matchActionController(context)));
  return router;
}
