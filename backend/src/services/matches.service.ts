import type { AuthDb, Tx } from '../db/types';
import {
  eligibleOffers,
  findMatch,
  hasActiveMatch,
  insertMatch,
  isActiveMember,
  listMatches,
  lockListing,
  setRequestStatus,
  updateMatch
} from '../models/matches.model';
import type { MatchRow, MatchStatus } from '../models/matches.model';
import type { MembershipRow } from '../models/memberships.model';
import { HttpError } from '../utils/httpError';
import { notifyMatch } from './notifications.service';
import { toSqlDateTime } from './tokens';

export const MATCH_ACTIONS = ['accept', 'decline', 'withdraw', 'start', 'confirm', 'cancel'] as const;
export type MatchAction = (typeof MATCH_ACTIONS)[number];
type Side = 'requester' | 'helper';

// Which statuses each action starts from, and who may take it.
const RULES: Record<MatchAction, { from: MatchStatus[]; by: Side[] }> = {
  accept: { from: ['pending'], by: ['requester'] },
  decline: { from: ['pending'], by: ['requester'] },
  withdraw: { from: ['pending'], by: ['helper'] },
  start: { from: ['matched'], by: ['requester', 'helper'] },
  confirm: { from: ['in_progress', 'awaiting_confirmation'], by: ['requester', 'helper'] },
  cancel: { from: ['matched', 'in_progress', 'awaiting_confirmation'], by: ['requester', 'helper'] }
};

const notFound = () => new HttpError(404, 'not_found', 'This could not be found.');
const conflict = (code: string, message: string) => new HttpError(409, code, message);
const unavailable = () => conflict('unavailable', 'This is no longer available.');

const mine = (memberships: MembershipRow[], id: number) => memberships.some((m) => m.id === id);

function sideOf(row: MatchRow, memberships: MembershipRow[]): Side {
  if (mine(memberships, row.requester_membership_id)) return 'requester';
  if (mine(memberships, row.helper_membership_id)) return 'helper';
  // Anyone else gets the same answer as for a missing record.
  throw notFound();
}

const time = (value: Date | null) => value?.toISOString() ?? null;

// Names only: no email address or other account detail of either person.
function toDto(row: MatchRow, side: Side) {
  const cancelledBy =
    row.cancelled_by_membership_id === null
      ? null
      : row.cancelled_by_membership_id === row.requester_membership_id
        ? 'requester'
        : 'helper';
  return {
    id: String(row.id),
    side,
    status: row.status,
    available: Boolean(row.still_available),
    communityName: row.community_name,
    requesterId: String(row.requester_membership_id),
    helperId: String(row.helper_membership_id),
    requesterName: row.requester_name,
    helperName: row.helper_name,
    request: {
      id: String(row.request_id),
      title: row.request_title,
      description: row.request_description,
      quantity: row.request_quantity
    },
    offer: {
      id: String(row.offer_id),
      title: row.offer_title,
      description: row.offer_description,
      availability: row.offer_availability,
      quantityLimit: row.offer_quantity_limit
    },
    createdAt: row.created_at.toISOString(),
    decidedAt: time(row.decided_at),
    startedAt: time(row.started_at),
    requesterConfirmedAt: time(row.requester_confirmed_at),
    helperConfirmedAt: time(row.helper_confirmed_at),
    completedAt: time(row.completed_at),
    cancelledAt: time(row.cancelled_at),
    cancelledBy
  };
}

export async function getMatches(db: AuthDb, memberships: MembershipRow[], page: { page: number; pageSize: number }) {
  const { rows, total } = memberships.length
    ? await listMatches(db, memberships.map((m) => m.id), page)
    : { rows: [], total: 0 };
  return {
    data: rows.map((row) => toDto(row, sideOf(row, memberships))),
    page: { page: page.page, pageSize: page.pageSize, total }
  };
}

export async function getMatch(db: AuthDb, memberships: MembershipRow[], id: number) {
  const row = await findMatch(db, id);
  if (!row) throw notFound();
  return toDto(row, sideOf(row, memberships));
}

// The member's membership in the request's community, if the request can take offers from them.
async function openRequest(tx: Tx, memberships: MembershipRow[], requestId: number) {
  const request = await lockListing(tx, 'requests', requestId);
  const membership = memberships.find((m) => m.community_id === request?.community_id);
  // Unapproved, withdrawn and other communities' requests all look missing.
  if (!request || !request.available || !membership) throw notFound();
  if (request.owner_membership_id === membership.id) {
    throw new HttpError(403, 'own_request', 'You cannot offer help on your own request.');
  }
  // Sample requests have no owner, so nobody could answer.
  if (request.owner_membership_id === null || request.status !== 'published') throw unavailable();
  // Nor could someone who has since been removed from the community.
  if (!(await isActiveMember(tx, request.owner_membership_id))) throw unavailable();
  return { request, membership };
}

export function getEligibleOffers(db: AuthDb, memberships: MembershipRow[], requestId: number) {
  return db.transaction(async (tx) => {
    const { membership } = await openRequest(tx, memberships, requestId);
    const offers = await eligibleOffers(tx, membership.id);
    return offers.map((offer) => ({ id: String(offer.id), title: offer.title }));
  });
}

const isDuplicateKey = (error: unknown) => (error as { code?: string }).code === 'ER_DUP_ENTRY';

export async function submitOffer(
  db: AuthDb,
  memberships: MembershipRow[],
  input: { requestId: number; offerId: number },
  now: number
) {
  let id: number;
  try {
    id = await db.transaction(async (tx) => {
      const { request, membership } = await openRequest(tx, memberships, input.requestId);
      const offer = await lockListing(tx, 'offers', input.offerId);
      if (!offer || offer.owner_membership_id !== membership.id) throw notFound();
      if (!offer.available) throw unavailable();
      return insertMatch(tx, {
        communityId: request.community_id,
        requestId: input.requestId,
        offerId: input.offerId,
        helperId: membership.id,
        now: toSqlDateTime(now)
      });
    });
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict('duplicate', 'You already have an open offer on this request.');
    throw error;
  }
  await notifyMatch(db, id);
  return getMatch(db, memberships, id);
}

export async function actOnMatch(
  db: AuthDb,
  memberships: MembershipRow[],
  id: number,
  action: MatchAction,
  now: number
) {
  const found = await findMatch(db, id);
  if (!found) throw notFound();
  const side = sideOf(found, memberships);
  const rule = RULES[action];
  if (!rule.by.includes(side)) {
    throw new HttpError(403, 'forbidden', 'The other person has to do that.');
  }
  const at = toSqlDateTime(now);

  await db.transaction(async (tx) => {
    const request = await lockListing(tx, 'requests', found.request_id);
    const offer = await lockListing(tx, 'offers', found.offer_id);
    // Read again under the locks: another action may have finished first.
    const row = await tx
      .query<{ status: MatchStatus; requester_confirmed_at: Date | null; helper_confirmed_at: Date | null }>(
        'SELECT status, requester_confirmed_at, helper_confirmed_at FROM assistance_matches WHERE id = ? FOR UPDATE',
        [id]
      )
      .then((rows) => rows[0]);
    if (!row || !request || !offer) throw notFound();
    if (!rule.from.includes(row.status)) {
      throw conflict('invalid_state', 'That step is not possible now. Reload to see the current status.');
    }
    const actor = side === 'requester' ? found.requester_membership_id : found.helper_membership_id;
    const change = (changes: Record<string, string | number>) => updateMatch(tx, id, { ...changes, updated_at: at });

    switch (action) {
      case 'accept':
        if (!request.available || !offer.available || !(await isActiveMember(tx, found.helper_membership_id))) {
          throw unavailable();
        }
        if (request.status !== 'published' || (await hasActiveMatch(tx, 'requests', found.request_id))) {
          throw conflict('already_matched', 'This request already has an accepted offer.');
        }
        if (await hasActiveMatch(tx, 'offers', found.offer_id)) {
          throw conflict('offer_busy', 'That offer is helping with another request right now.');
        }
        await change({ status: 'matched', decided_at: at });
        await setRequestStatus(tx, found.request_id, 'matched');
        break;
      case 'decline':
        await change({ status: 'declined', decided_at: at });
        break;
      case 'withdraw':
        await change({ status: 'withdrawn' });
        break;
      case 'start':
        await change({ status: 'in_progress', started_at: at, started_by_membership_id: actor });
        await setRequestStatus(tx, found.request_id, 'in-progress');
        break;
      case 'confirm': {
        const [own, theirs] =
          side === 'requester'
            ? [row.requester_confirmed_at, row.helper_confirmed_at]
            : [row.helper_confirmed_at, row.requester_confirmed_at];
        if (own) throw conflict('already_confirmed', 'You already confirmed.');
        await change({
          [`${side}_confirmed_at`]: at,
          status: theirs ? 'completed' : 'awaiting_confirmation',
          ...(theirs ? { completed_at: at, completed_by_membership_id: actor } : {})
        });
        if (theirs) await setRequestStatus(tx, found.request_id, 'completed');
        break;
      }
      case 'cancel': {
        await change({ status: 'cancelled', cancelled_at: at, cancelled_by_membership_id: actor });
        await setRequestStatus(tx, found.request_id, 'published');
        break;
      }
    }
  });
  await notifyMatch(db, id);
  return getMatch(db, memberships, id);
}
