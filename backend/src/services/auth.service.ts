import type { AuthDb } from '../db/types';
import { findInvitationByHash, lockInvitation, markInvitationUsed } from '../models/invitations.model';
import type { InvitationRow } from '../models/invitations.model';
import { insertMember } from '../models/memberships.model';
import { findCredentials, insertProfile, insertUser } from '../models/users.model';
import { HttpError } from '../utils/httpError';
import { hashPassword, verifyPassword } from './password';
import { createSession } from './sessions.service';
import { hashInvitationCode, newSessionToken, toSqlDateTime } from './tokens';

// One answer for every reason, so a response never says whether a code or account exists.
const invalidInvitation = () =>
  new HttpError(400, 'invalid_invitation', 'This invitation is not valid. Ask your coordinator for a new one.');

function redeemable(invitation: InvitationRow | undefined, email: string, now: number): invitation is InvitationRow {
  return (
    invitation !== undefined &&
    invitation.email === email &&
    invitation.used_at === null &&
    invitation.revoked_at === null &&
    now < invitation.expires_at.getTime()
  );
}

export interface Registration {
  email: string;
  code: string;
  displayName: string;
  password: string;
}

// Creates the account, profile and member role, uses up the invitation and signs in.
// shortcut: an email that already has an account cannot join a second community, add a
// signed-in "accept invitation" endpoint when that is needed.
export async function register(
  db: AuthDb,
  invitationKey: string,
  input: Registration,
  now: number
): Promise<string> {
  const found = await findInvitationByHash(db, hashInvitationCode(invitationKey, input.code));
  if (!redeemable(found, input.email, now)) {
    throw invalidInvitation();
  }
  // Hashed outside the transaction: it is slow, and only a valid code reaches it.
  const passwordHash = await hashPassword(input.password);
  try {
    return await db.transaction(async (tx) => {
      const invitation = await lockInvitation(tx, found.id);
      if (!redeemable(invitation, input.email, now)) {
        throw invalidInvitation();
      }
      const userId = await insertUser(tx, input.email, passwordHash);
      await insertProfile(tx, userId, input.displayName);
      await insertMember(tx, invitation.community_id, userId);
      await markInvitationUsed(tx, invitation.id, userId, toSqlDateTime(now));
      return createSession(tx, userId, now);
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      throw invalidInvitation();
    }
    throw error;
  }
}

// Verified against when the email is unknown, so both failures take about as long.
let decoyHash: Promise<string> | undefined;

// Returns a new session token, or undefined for any wrong email, password or account.
export async function signIn(db: AuthDb, email: string, password: string, now: number): Promise<string | undefined> {
  const user = await findCredentials(db, email);
  decoyHash ??= hashPassword(newSessionToken());
  const matches = await verifyPassword(user?.password_hash ?? (await decoyHash), password);
  if (!user || !matches || user.account_status !== 'active') {
    return undefined;
  }
  return createSession(db, user.id, now);
}
