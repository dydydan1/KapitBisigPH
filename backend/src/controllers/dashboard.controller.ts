import type { Request, Response } from 'express';
import { sessionOf } from '../middleware/session';
import { getDashboard, getMembers } from '../services/dashboard.service';
import { coordinatorMembership } from '../services/invitations.service';
import { HttpError } from '../utils/httpError';
import { optionalChoice, optionalSearch, parseDetailId, parsePagination } from '../utils/validation';
import type { AuthContext } from './auth.controller';

// The community in the address is only honoured if the session says they coordinate it.
export function coordinatedCommunity(req: Request, res: Response): number {
  const id = parseDetailId(req.params.communityId);
  if (id === undefined) {
    throw new HttpError(404, 'not_found', 'This could not be found.');
  }
  return coordinatorMembership(sessionOf(res).memberships, id).community_id;
}

export const dashboardController = (context: AuthContext) => async (req: Request, res: Response) => {
  res.json({ data: await getDashboard(context.db, coordinatedCommunity(req, res)) });
};

export const memberListController = (context: AuthContext) => async (req: Request, res: Response) => {
  const communityId = coordinatedCommunity(req, res);
  const filters = {
    ...parsePagination(req.query),
    search: optionalSearch(req.query.q),
    role: optionalChoice(req.query.role, 'role', ['member', 'coordinator'] as const),
    status: optionalChoice(req.query.status, 'status', ['active', 'revoked'] as const)
  };
  res.json(await getMembers(context.db, communityId, filters));
};
