import type { Db, Tx } from '../db/types';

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

export function listInvitations(db: Db, communityId: number): Promise<InvitationRow[]> {
  return db.query<InvitationRow>(
    `SELECT ${COLUMNS} FROM invitations WHERE community_id = ? ORDER BY created_at DESC, id DESC LIMIT 100`,
    [communityId]
  );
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
