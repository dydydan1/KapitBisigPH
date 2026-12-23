import type { Request, Response } from 'express';
import type { createAttemptLimiter } from '../middleware/attemptLimiter';
import { sessionOf } from '../middleware/session';
import {
  coordinatorMembership,
  createInvitation,
  getInvitations,
  revokeInvitation
} from '../services/invitations.service';
import { HttpError } from '../utils/httpError';
import { optionalChoice, optionalSearch, parseDetailId, parseEmail, parsePagination } from '../utils/validation';
import type { AuthContext } from './auth.controller';

function idParam(value: unknown): number {
  const id = parseDetailId(value);
  if (id === undefined) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  return id;
}

export const createInvitationController =
  (context: AuthContext, limiter: ReturnType<typeof createAttemptLimiter>) => async (req: Request, res: Response) => {
    const session = sessionOf(res);
    const membership = coordinatorMembership(session.memberships, idParam(req.params.communityId));
    const email = parseEmail((req.body as Record<string, unknown> | undefined)?.email);
    limiter.take(String(session.userId), res);
    const invitation = await createInvitation(context.db, context.invitationKey, membership, email, context.now());
    res.status(201).json({ data: invitation });
  };

export const listInvitationsController = (context: AuthContext) => async (req: Request, res: Response) => {
  const membership = coordinatorMembership(sessionOf(res).memberships, idParam(req.params.communityId));
  const filters = {
    ...parsePagination(req.query),
    search: optionalSearch(req.query.q),
    status: optionalChoice(req.query.status, 'status', ['pending', 'used', 'revoked', 'expired'] as const)
  };
  res.json(await getInvitations(context.db, membership.community_id, filters, context.now()));
};

export const revokeInvitationController = (context: AuthContext) => async (req: Request, res: Response) => {
  await revokeInvitation(context.db, sessionOf(res).memberships, idParam(req.params.invitationId), context.now());
  res.status(204).end();
};
