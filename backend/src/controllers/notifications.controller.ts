import type { Request, Response } from 'express';
import { sessionOf } from '../middleware/session';
import {
  getNotifications,
  getUnreadCount,
  readAllNotifications,
  readNotification
} from '../services/notifications.service';
import { HttpError } from '../utils/httpError';
import { optionalChoice, parseDetailId, parsePagination } from '../utils/validation';
import type { AuthContext } from './auth.controller';

// The recipient is always the signed-in user.
export const notificationListController = (context: AuthContext) => async (req: Request, res: Response) => {
  const { userId, memberships } = sessionOf(res);
  const unread = optionalChoice(req.query.unread, 'unread', ['true', 'false'] as const) === 'true';
  res.json(await getNotifications(context.db, userId, memberships, { ...parsePagination(req.query), unread }));
};

export const unreadCountController = (context: AuthContext) => async (_req: Request, res: Response) => {
  const { userId, memberships } = sessionOf(res);
  res.json({ data: await getUnreadCount(context.db, userId, memberships) });
};

export const readController = (context: AuthContext) => async (req: Request, res: Response) => {
  const { userId, memberships } = sessionOf(res);
  const id = parseDetailId(req.params.id);
  if (id === undefined) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  await readNotification(context.db, userId, memberships, id, context.now());
  res.status(204).end();
};

export const readAllController = (context: AuthContext) => async (_req: Request, res: Response) => {
  const { userId, memberships } = sessionOf(res);
  await readAllNotifications(context.db, userId, memberships, context.now());
  res.status(204).end();
};
