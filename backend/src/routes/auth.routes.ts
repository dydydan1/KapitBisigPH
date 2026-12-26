import { Router } from 'express';
import type { RequestHandler } from 'express';
import { registerController, sessionController, signInController, signOutController } from '../controllers/auth.controller';
import type { AuthContext } from '../controllers/auth.controller';
import {
  createInvitationController,
  listInvitationsController,
  revokeInvitationController
} from '../controllers/invitations.controller';
import { dashboardController, memberListController } from '../controllers/dashboard.controller';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAttemptLimiter } from '../middleware/attemptLimiter';
import { requireCsrf, requireOrigin, requireSession } from '../middleware/session';
import { createListingRouter } from './listings.routes';
import { createMatchRouter } from './matches.routes';
import { createNotificationRouter } from './notifications.routes';
import { createPhotoRouter } from './photos.routes';

const noStore: RequestHandler = (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
};

// Accounts, sessions and invitations. Middleware is set per route, so none of it
// touches the public listing endpoints, and they keep their own rate limiter.
export function createAuthRouter(context: AuthContext): Router {
  const router = Router();
  const { db, now } = context;
  const signInLimiter = createAttemptLimiter(5, 15 * 60_000, now);
  const redeemLimiter = createAttemptLimiter(10, 60 * 60_000, now);
  const inviteLimiter = createAttemptLimiter(20, 24 * 60 * 60_000, now);

  const origin = requireOrigin(context.appOrigin);
  const session = requireSession(db, now);
  const csrf = requireCsrf(context.sessionSecret);
  const read = [noStore, session];
  const write = [noStore, origin, session, csrf];

  router.post('/auth/register', noStore, origin, asyncHandler(registerController(context, redeemLimiter)));
  router.post('/auth/sign-in', noStore, origin, asyncHandler(signInController(context, signInLimiter)));
  router.get('/auth/session', read, asyncHandler(sessionController(context)));
  router.post('/auth/sign-out', write, asyncHandler(signOutController(context)));
  router.get('/communities/:communityId/invitations', read, asyncHandler(listInvitationsController(context)));
  router.post(
    '/communities/:communityId/invitations',
    write,
    asyncHandler(createInvitationController(context, inviteLimiter))
  );
  router.post('/invitations/:invitationId/revoke', write, asyncHandler(revokeInvitationController(context)));
  router.get('/communities/:communityId/dashboard', read, asyncHandler(dashboardController(context)));
  router.get('/communities/:communityId/members', read, asyncHandler(memberListController(context)));
  router.use(createListingRouter(context, { read, write }));
  router.use(createMatchRouter(context, { read, write }));
  router.use(createNotificationRouter(context, { read, write }));
  router.use(createPhotoRouter(context, { read, write }));
  return router;
}
