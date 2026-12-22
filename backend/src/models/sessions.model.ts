import type { Tx } from '../db/types';

export interface SessionRow {
  id: number;
  user_id: number;
  expires_at: Date;
  last_seen_at: Date;
  revoked_at: Date | null;
  email: string;
  account_status: 'active' | 'disabled';
  display_name: string;
}

export async function findSession(db: Tx, sessionHash: string): Promise<SessionRow | undefined> {
  const rows = await db.query<SessionRow>(
    `SELECT s.id, s.user_id, s.expires_at, s.last_seen_at, s.revoked_at,
            u.email, u.account_status, p.display_name
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN user_profiles p ON p.user_id = s.user_id
      WHERE s.session_hash = ?`,
    [sessionHash]
  );
  return rows[0];
}

export async function insertSession(
  db: Tx,
  session: { hash: string; userId: number; now: string; expiresAt: string }
): Promise<void> {
  await db.execute(
    'INSERT INTO sessions (session_hash, user_id, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?)',
    [session.hash, session.userId, session.now, session.expiresAt, session.now]
  );
}

export async function touchSession(db: Tx, id: number, now: string): Promise<void> {
  await db.execute('UPDATE sessions SET last_seen_at = ? WHERE id = ? AND revoked_at IS NULL', [now, id]);
}

export async function revokeSession(db: Tx, sessionHash: string, now: string): Promise<void> {
  await db.execute('UPDATE sessions SET revoked_at = ? WHERE session_hash = ? AND revoked_at IS NULL', [
    now,
    sessionHash
  ]);
}

// One batch of dead sessions. A live session matches none of the three conditions.
export async function deleteDeadSessions(
  db: Tx,
  cutoffs: { expired: string; idle: string; revoked: string }
): Promise<number> {
  const result = await db.execute(
    'DELETE FROM sessions WHERE expires_at <= ? OR last_seen_at <= ? OR revoked_at <= ? LIMIT 500',
    [cutoffs.expired, cutoffs.idle, cutoffs.revoked]
  );
  return result.affectedRows;
}
