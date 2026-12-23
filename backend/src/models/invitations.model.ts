import type { Db, SqlParam, Tx } from '../db/types';
import { escapeLike } from './likeEscape';

export interface InvitationRow {
  id: number;
  community_id: number;
  email: string;
  expires_at: Date;
  used_at: Date | null;
  revoked_at: Date | null;
  created_at: Date;
}

const COLUMNS = 'id, community_id, email, expires_at, used_at, revoked_at, created_at';

export async function findInvitationByHash(db: Db, codeHash: string): Promise<InvitationRow | undefined> {
  const rows = await db.query<InvitationRow>(`SELECT ${COLUMNS} FROM invitations WHERE code_hash = ?`, [codeHash]);
  return rows[0];
}

// Locks the row until the transaction ends, so one code cannot be redeemed twice.
export async function lockInvitation(tx: Tx, id: number): Promise<InvitationRow | undefined> {
  const rows = await tx.query<InvitationRow>(`SELECT ${COLUMNS} FROM invitations WHERE id = ? FOR UPDATE`, [id]);
  return rows[0];
}

export async function findInvitationById(db: Db, id: number): Promise<InvitationRow | undefined> {
  const rows = await db.query<InvitationRow>(`SELECT ${COLUMNS} FROM invitations WHERE id = ?`, [id]);
  return rows[0];
}

export type InvitationStatus = 'pending' | 'used' | 'revoked' | 'expired';

// Must agree with statusOf() in the service.
const OPEN = 'used_at IS NULL AND revoked_at IS NULL';
const STATUS_SQL: Record<InvitationStatus, string> = {
  used: 'used_at IS NOT NULL',
  revoked: 'used_at IS NULL AND revoked_at IS NOT NULL',
  expired: `${OPEN} AND expires_at <= ?`,
  pending: `${OPEN} AND expires_at > ?`
};

export interface InvitationFilters {
  search?: string;
  status?: InvitationStatus;
  now: string;
  page: number;
  pageSize: number;
}

export async function listInvitations(db: Db, communityId: number, filters: InvitationFilters) {
  const conditions = ['community_id = ?'];
  const params: SqlParam[] = [communityId];
  if (filters.status) {
    conditions.push(STATUS_SQL[filters.status]);
    if (STATUS_SQL[filters.status].includes('?')) params.push(filters.now);
  }
  if (filters.search) {
    conditions.push("email LIKE ? ESCAPE '!'");
    params.push(`%${escapeLike(filters.search)}%`);
  }
  const from = `FROM invitations WHERE ${conditions.join(' AND ')}`;
  // Both numbers were validated as whole numbers.
  const limit = Math.trunc(filters.pageSize);
  const offset = Math.trunc((filters.page - 1) * filters.pageSize);
  const rows = await db.query<InvitationRow>(
    `SELECT ${COLUMNS} ${from} ORDER BY created_at DESC, id DESC LIMIT ${limit} OFFSET ${offset}`,
    params
  );
  const counts = await db.query<{ total: number | string }>(`SELECT COUNT(*) AS total ${from}`, params);
  return { rows, total: Number(counts[0]?.total ?? 0) };
}

export async function insertInvitation(
  db: Tx,
  invitation: {
    communityId: number;
    email: string;
    codeHash: string;
    expiresAt: string;
    membershipId: number;
    now: string;
  }
): Promise<number> {
  const result = await db.execute(
    `INSERT INTO invitations (community_id, email, code_hash, expires_at, created_by_membership_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      invitation.communityId,
      invitation.email,
      invitation.codeHash,
      invitation.expiresAt,
      invitation.membershipId,
      invitation.now
    ]
  );
  return result.insertId;
}

export async function markInvitationUsed(tx: Tx, id: number, userId: number, now: string): Promise<void> {
  await tx.execute('UPDATE invitations SET used_at = ?, used_by_user_id = ?, updated_at = ? WHERE id = ?', [
    now,
    userId,
    now,
    id
  ]);
}

export async function markInvitationRevoked(db: Tx, id: number, now: string): Promise<boolean> {
  const result = await db.execute(
    'UPDATE invitations SET revoked_at = ?, updated_at = ? WHERE id = ? AND used_at IS NULL AND revoked_at IS NULL',
    [now, now, id]
  );
  return result.affectedRows === 1;
}
