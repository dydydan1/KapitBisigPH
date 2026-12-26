import { Router } from 'express';
import type { RequestHandler, Response } from 'express';
import type { AuthContext } from '../controllers/auth.controller';
import { asyncHandler } from '../middleware/asyncHandler';
import { createAttemptLimiter } from '../middleware/attemptLimiter';
import { sessionOf } from '../middleware/session';
import { deletePhoto, findMemberPhoto, findPhoto, savePhoto } from '../models/photos.model';
import { toSqlDateTime } from '../services/tokens';
import { HttpError } from '../utils/httpError';
import { parsePhoto } from '../utils/photo';
import { parseDetailId } from '../utils/validation';

function send(res: Response, image: Buffer | undefined) {
  // A missing photo and one the viewer may not see look the same.
  if (!image) throw new HttpError(404, 'not_found', 'This could not be found.');
  res.set({ 'Content-Type': 'image/jpeg', 'X-Content-Type-Options': 'nosniff' }).send(image);
}

// Profile photos. A person changes only their own: the account comes from the session.
export function createPhotoRouter(
  context: AuthContext,
  { read, write }: { read: RequestHandler[]; write: RequestHandler[] }
): Router {
  const router = Router();
  const { db } = context;
  const uploadLimiter = createAttemptLimiter(20, 60 * 60_000, context.now);

  router.get(
    '/profile/photo',
    read,
    asyncHandler(async (_req, res) => send(res, await findPhoto(db, sessionOf(res).userId)))
  );
  router.post(
    '/profile/photo',
    write,
    asyncHandler(async (req, res) => {
      const { userId } = sessionOf(res);
      const image = parsePhoto((req.body as Record<string, unknown> | undefined)?.image);
      uploadLimiter.take(String(userId), res);
      await savePhoto(db, userId, image, toSqlDateTime(context.now()));
      res.status(204).end();
    })
  );
  router.post(
    '/profile/photo/remove',
    write,
    asyncHandler(async (_req, res) => {
      await deletePhoto(db, sessionOf(res).userId);
      res.status(204).end();
    })
  );
  router.get(
    '/members/:membershipId/photo',
    read,
    asyncHandler(async (req, res) => {
      const id = parseDetailId(req.params.membershipId);
      const communities = sessionOf(res).memberships.map((m) => m.community_id);
      send(res, id === undefined ? undefined : await findMemberPhoto(db, id, communities));
    })
  );
  return router;
}
