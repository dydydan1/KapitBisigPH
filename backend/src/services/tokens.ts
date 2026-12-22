import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const newSessionToken = (): string => randomBytes(32).toString('base64url');
export const newInvitationCode = (): string => randomBytes(18).toString('base64url');

export const hashSessionToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const hashInvitationCode = (key: string, code: string): string =>
  createHmac('sha256', key).update(code).digest('hex');

export const csrfTokenFor = (secret: string, sessionToken: string): string =>
  createHmac('sha256', secret).update(sessionToken).digest('base64url');

// Constant time for equal lengths. The expected length is not a secret.
export function sameToken(expected: string, given: string): boolean {
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

// UTC "YYYY-MM-DD HH:MM:SS", the form the DATETIME columns take.
export const toSqlDateTime = (milliseconds: number): string =>
  new Date(milliseconds).toISOString().slice(0, 19).replace('T', ' ');
