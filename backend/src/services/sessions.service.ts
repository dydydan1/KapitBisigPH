import type { AuthDb, Tx } from '../db/types';
import { findActiveMemberships } from '../models/memberships.model';
import type { MembershipRow } from '../models/memberships.model';
import { deleteDeadSessions, findSession, insertSession, touchSession } from '../models/sessions.model';
import { hashSessionToken, newSessionToken, toSqlDateTime } from './tokens';

const DAY_MS = 86_400_000;
export const IDLE_TIMEOUT_MS = 7 * DAY_MS;
export const ABSOLUTE_LIFETIME_MS = 30 * DAY_MS;
export const LAST_SEEN_INTERVAL_MS = 5 * 60_000;

export interface Session {
  id: number;
  userId: number;
  email: string;
  displayName: string;
  lastSeenAt: number;
  memberships: MembershipRow[];
}

export async function createSession(db: Tx, userId: number, now: number): Promise<string> {
  const token = newSessionToken();
  await insertSession(db, {
    hash: hashSessionToken(token),
    userId,
    now: toSqlDateTime(now),
    expiresAt: toSqlDateTime(now + ABSOLUTE_LIFETIME_MS)
  });
  return token;
}

// Undefined for an unknown, revoked, expired or idle session, and for a disabled account.
// Memberships are read every time, so a removed role stops working on the next request.
export async function loadSession(db: AuthDb, token: string, now: number): Promise<Session | undefined> {
  const row = await findSession(db, hashSessionToken(token));
  if (
    !row ||
    row.revoked_at !== null ||
    row.account_status !== 'active' ||
    now >= row.expires_at.getTime() ||
    now - row.last_seen_at.getTime() >= IDLE_TIMEOUT_MS
  ) {
    return undefined;
  }
  return {
    id: row.id,
    userId: row.user_id,
    email: row.email,
    displayName: row.display_name,
    lastSeenAt: row.last_seen_at.getTime(),
    memberships: await findActiveMemberships(db, row.user_id)
  };
}

// Writes last_seen_at at most once every five minutes per session.
export async function recordActivity(db: Tx, session: Session, now: number): Promise<void> {
  if (now - session.lastSeenAt >= LAST_SEEN_INTERVAL_MS) {
    await touchSession(db, session.id, toSqlDateTime(now));
  }
}

export function cleanUpSessions(db: Tx, now: number): Promise<number> {
  return deleteDeadSessions(db, {
    expired: toSqlDateTime(now),
    idle: toSqlDateTime(now - IDLE_TIMEOUT_MS),
    revoked: toSqlDateTime(now - DAY_MS)
  });
}
