import { Router } from 'express';
import type { RequestHandler } from 'express';
import type { AuthContext } from '../controllers/auth.controller';
import {
  notificationListController,
  readAllController,
  readController,
  unreadCountController
} from '../controllers/notifications.controller';
import { asyncHandler } from '../middleware/asyncHandler';

export function createNotificationRouter(
  context: AuthContext,
  { read, write }: { read: RequestHandler[]; write: RequestHandler[] }
): Router {
  const router = Router();
  router.get('/notifications', read, asyncHandler(notificationListController(context)));
  router.get('/notifications/unread-count', read, asyncHandler(unreadCountController(context)));
  router.post('/notifications/read-all', write, asyncHandler(readAllController(context)));
  router.post('/notifications/:id/read', write, asyncHandler(readController(context)));
  return router;
}
