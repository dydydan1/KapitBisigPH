import type { AuthDb } from '../db/types';
import {
  findInvitationById,
  insertInvitation,
  listInvitations,
  markInvitationRevoked
} from '../models/invitations.model';
import type { InvitationFilters, InvitationRow, InvitationStatus } from '../models/invitations.model';
import type { MembershipRow } from '../models/memberships.model';
import { HttpError } from '../utils/httpError';
import { hashInvitationCode, newInvitationCode, toSqlDateTime } from './tokens';

export const INVITATION_LIFETIME_MS = 7 * 86_400_000;

export function coordinatorMembership(memberships: readonly MembershipRow[], communityId: number): MembershipRow {
  const membership = memberships.find((m) => m.community_id === communityId && m.role === 'coordinator');
  if (!membership) {
    throw new HttpError(403, 'forbidden', 'Only a coordinator of this community can do that.');
  }
  return membership;
}

// Invitations only ever create members: no input chooses a role.
export async function createInvitation(
  db: AuthDb,
  invitationKey: string,
  membership: MembershipRow,
  email: string,
  now: number
) {
  const code = newInvitationCode();
  const expires = now + INVITATION_LIFETIME_MS;
  const id = await insertInvitation(db, {
    communityId: membership.community_id,
    email,
    codeHash: hashInvitationCode(invitationKey, code),
    expiresAt: toSqlDateTime(expires),
    membershipId: membership.id,
    now: toSqlDateTime(now)
  });
  // The code is returned this once. Only its HMAC is stored.
  return { id: String(id), email, code, expiresAt: new Date(expires).toISOString() };
}

function statusOf(row: InvitationRow, now: number): InvitationStatus {
  if (row.used_at) return 'used';
  if (row.revoked_at) return 'revoked';
  return now >= row.expires_at.getTime() ? 'expired' : 'pending';
}

export async function getInvitations(
  db: AuthDb,
  communityId: number,
  filters: Omit<InvitationFilters, 'now'>,
  now: number
) {
  const { rows, total } = await listInvitations(db, communityId, { ...filters, now: toSqlDateTime(now) });
  return {
    data: rows.map((row) => ({
      id: String(row.id),
      email: row.email,
      status: statusOf(row, now),
      createdAt: row.created_at.toISOString(),
      expiresAt: row.expires_at.toISOString(),
      usedAt: row.used_at?.toISOString() ?? null,
      revokedAt: row.revoked_at?.toISOString() ?? null
    })),
    page: { page: filters.page, pageSize: filters.pageSize, total }
  };
}

const notFound = () => new HttpError(404, 'not_found', 'This invitation could not be found.');

// Another community's invitation looks the same as a missing one.
export async function revokeInvitation(
  db: AuthDb,
  memberships: readonly MembershipRow[],
  id: number,
  now: number
): Promise<void> {
  const invitation = await findInvitationById(db, id);
  const allowed = memberships.some(
    (m) => m.role === 'coordinator' && m.community_id === invitation?.community_id
  );
  if (!invitation || !allowed) {
    throw notFound();
  }
  if (!(await markInvitationRevoked(db, id, toSqlDateTime(now)))) {
    throw new HttpError(409, 'invitation_closed', 'This invitation was already used or revoked.');
  }
}
