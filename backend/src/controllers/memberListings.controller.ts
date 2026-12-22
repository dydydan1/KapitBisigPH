import type { Request, Response } from 'express';
import type { createAttemptLimiter } from '../middleware/attemptLimiter';
import { sessionOf } from '../middleware/session';
import { coordinatorMembership } from '../services/invitations.service';
import {
  createListing,
  editListing,
  getForReview,
  getOwnListing,
  getOwnListings,
  getReviewQueue,
  reviewListing,
  withdrawListing
} from '../services/memberListings.service';
import { HttpError } from '../utils/httpError';
import { optionalChoice, parseDetailId, parseListingInput, parsePagination } from '../utils/validation';
import type { ListingKind } from '../utils/validation';
import type { AuthContext } from './auth.controller';

type Limiter = ReturnType<typeof createAttemptLimiter>;

// The route pattern allows only these two values.
const kindOf = (req: Request) => req.params.kind as ListingKind;
const bodyOf = (req: Request) => (req.body ?? {}) as Record<string, unknown>;

function idParam(value: unknown): number {
  const id = parseDetailId(value);
  if (id === undefined) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  return id;
}

export const ownListController = (context: AuthContext) => async (req: Request, res: Response) => {
  res.json(await getOwnListings(context.db, kindOf(req), sessionOf(res).memberships, parsePagination(req.query)));
};

export const ownDetailController = (context: AuthContext) => async (req: Request, res: Response) => {
  const data = await getOwnListing(context.db, kindOf(req), sessionOf(res).memberships, idParam(req.params.id));
  res.json({ data });
};

export const createListingController =
  (context: AuthContext, limiter: Limiter) => async (req: Request, res: Response) => {
    const session = sessionOf(res);
    // The community is chosen from the user's own memberships. The owner is that membership.
    const communityId = parseDetailId(bodyOf(req).communityId);
    const membership = session.memberships.find((m) => m.community_id === communityId);
    if (!membership) {
      throw new HttpError(403, 'forbidden', 'You are not a member of that community.');
    }
    const input = parseListingInput(kindOf(req), bodyOf(req));
    limiter.take(String(session.userId), res);
    const data = await createListing(context.db, kindOf(req), membership, input, context.now());
    res.status(201).json({ data });
  };

export const editListingController =
  (context: AuthContext, limiter: Limiter) => async (req: Request, res: Response) => {
    const session = sessionOf(res);
    const input = parseListingInput(kindOf(req), bodyOf(req));
    limiter.take(String(session.userId), res);
    const data = await editListing(
      context.db,
      kindOf(req),
      session.memberships,
      idParam(req.params.id),
      input,
      context.now()
    );
    res.json({ data });
  };

export const withdrawController = (context: AuthContext) => async (req: Request, res: Response) => {
  await withdrawListing(context.db, kindOf(req), sessionOf(res).memberships, idParam(req.params.id), context.now());
  res.status(204).end();
};

const coordinatorOf = (req: Request, res: Response) =>
  coordinatorMembership(sessionOf(res).memberships, idParam(req.params.communityId));

export const reviewQueueController = (context: AuthContext) => async (req: Request, res: Response) => {
  const coordinator = coordinatorOf(req, res);
  const state = optionalChoice(req.query.state, 'state', ['pending', 'reviewed'] as const) ?? 'pending';
  res.json(await getReviewQueue(context.db, kindOf(req), coordinator, state, parsePagination(req.query)));
};

export const reviewDetailController = (context: AuthContext) => async (req: Request, res: Response) => {
  const coordinator = coordinatorOf(req, res);
  res.json({ data: await getForReview(context.db, kindOf(req), coordinator, idParam(req.params.id)) });
};

export const decisionController = (context: AuthContext) => async (req: Request, res: Response) => {
  const coordinator = coordinatorOf(req, res);
  const revision = bodyOf(req).revision;
  if (typeof revision !== 'number' || !Number.isInteger(revision) || revision < 1) {
    throw new HttpError(400, 'validation_error', 'revision must be a whole number.');
  }
  const state = req.params.decision === 'approve' ? 'approved' : 'rejected';
  await reviewListing(context.db, kindOf(req), coordinator, idParam(req.params.id), revision, state, context.now());
  res.status(204).end();
};
