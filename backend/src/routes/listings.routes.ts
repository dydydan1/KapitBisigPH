import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthContext } from '../controllers/auth.controller';
import {
  createListingController,
  decisionController,
  editListingController,
  ownDetailController,
  ownListController,
  reviewDetailController,
  reviewQueueController,
  withdrawController
} from '../controllers/memberListings.controller';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAttemptLimiter } from '../middleware/attemptLimiter';

// Members' own requests and offers, and coordinator review. All need a session. Changes
// also need the Origin and CSRF checks.
export function createListingRouter(
  context: AuthContext,
  { read, write }: { read: RequestHandler[]; write: RequestHandler[] }
): Router {
  const router = Router();
  const submitLimiter = createAttemptLimiter(30, 60 * 60_000, context.now);
  const own = '/my/:kind(requests|offers)';
  const review = '/communities/:communityId/moderation/:kind(requests|offers)';

  router.get(own, read, asyncHandler(ownListController(context)));
  router.post(own, write, asyncHandler(createListingController(context, submitLimiter)));
  router.get(`${own}/:id`, read, asyncHandler(ownDetailController(context)));
  router.put(`${own}/:id`, write, asyncHandler(editListingController(context, submitLimiter)));
  router.post(`${own}/:id/withdraw`, write, asyncHandler(withdrawController(context)));

  router.get(review, read, asyncHandler(reviewQueueController(context)));
  router.get(`${review}/:id`, read, asyncHandler(reviewDetailController(context)));
  router.post(`${review}/:id/:decision(approve|reject)`, write, asyncHandler(decisionController(context)));
  return router;
}
