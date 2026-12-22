import type { Request, Response } from 'express';
import type { createAttemptLimiter } from '../middleware/attemptLimiter';
import { sessionOf } from '../middleware/session';
import { actOnMatch, getEligibleOffers, getMatch, getMatches, submitOffer } from '../services/matches.service';
import type { MatchAction } from '../services/matches.service';
import { HttpError } from '../utils/httpError';
import { parseDetailId, parsePagination } from '../utils/validation';
import type { AuthContext } from './auth.controller';

type Limiter = ReturnType<typeof createAttemptLimiter>;

function idFrom(value: unknown): number {
  const id = parseDetailId(value);
  if (id === undefined) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  return id;
}

export const matchListController = (context: AuthContext) => async (req: Request, res: Response) => {
  res.json(await getMatches(context.db, sessionOf(res).memberships, parsePagination(req.query)));
};

export const matchDetailController = (context: AuthContext) => async (req: Request, res: Response) => {
  res.json({ data: await getMatch(context.db, sessionOf(res).memberships, idFrom(req.params.id)) });
};

export const eligibleOffersController = (context: AuthContext) => async (req: Request, res: Response) => {
  res.json({ data: await getEligibleOffers(context.db, sessionOf(res).memberships, idFrom(req.params.requestId)) });
};

// Only the two ids are read. Who is offering comes from the session.
export const submitMatchController =
  (context: AuthContext, limiter: Limiter) => async (req: Request, res: Response) => {
    const session = sessionOf(res);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const input = { requestId: idFrom(body.requestId), offerId: idFrom(body.offerId) };
    limiter.take(String(session.userId), res);
    res.status(201).json({ data: await submitOffer(context.db, session.memberships, input, context.now()) });
  };

export const matchActionController = (context: AuthContext) => async (req: Request, res: Response) => {
  const data = await actOnMatch(
    context.db,
    sessionOf(res).memberships,
    idFrom(req.params.id),
    req.params.action as MatchAction,
    context.now()
  );
  res.json({ data });
};
