import type { Request, Response } from 'express';
import type { AuthSecrets } from '../config/auth';
import type { AuthDb } from '../db/types';
import type { createAttemptLimiter } from '../middleware/attemptLimiter';
import { sessionOf } from '../middleware/session';
import { revokeSession } from '../models/sessions.model';
import { register, signIn } from '../services/auth.service';
import { ABSOLUTE_LIFETIME_MS } from '../services/sessions.service';
import { csrfTokenFor, hashSessionToken, toSqlDateTime } from '../services/tokens';
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '../utils/cookies';
import { HttpError } from '../utils/httpError';
import { parseDisplayName, parseEmail, parsePassword, requireString } from '../utils/validation';

type AttemptLimiter = ReturnType<typeof createAttemptLimiter>;

export interface AuthContext extends AuthSecrets {
  db: AuthDb;
  now: () => number;
}

// A browser that signs in again gives up its previous session.
async function startSession(context: AuthContext, req: Request, res: Response, token: string): Promise<void> {
  const previous = readSessionCookie(req);
  if (previous) {
    await revokeSession(context.db, hashSessionToken(previous), toSqlDateTime(context.now()));
  }
  setSessionCookie(res, token, ABSOLUTE_LIFETIME_MS);
}

export const registerController =
  (context: AuthContext, limiter: AttemptLimiter) => async (req: Request, res: Response) => {
    limiter.take(req.ip ?? 'unknown', res);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const token = await register(
      context.db,
      context.invitationKey,
      {
        email: parseEmail(body.email),
        code: requireString(body.code, 'code'),
        displayName: parseDisplayName(body.displayName),
        password: parsePassword(body.password)
      },
      context.now()
    );
    await startSession(context, req, res, token);
    res.status(201).json({ data: { registered: true } });
  };

export const signInController =
  (context: AuthContext, limiter: AttemptLimiter) => async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = parseEmail(body.email);
    const key = `${req.ip ?? 'unknown'}|${email}`;
    limiter.take(key, res);
    // Any password of a sensible size is checked, so the rules are not a hint.
    const password = typeof body.password === 'string' ? body.password.slice(0, 1024) : '';
    const token = await signIn(context.db, email, password, context.now());
    if (!token) {
      throw new HttpError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }
    limiter.refund(key);
    await startSession(context, req, res, token);
    res.json({ data: { signedIn: true } });
  };

export const sessionController = (context: AuthContext) => async (_req: Request, res: Response) => {
  const session = sessionOf(res);
  res.json({
    data: {
      user: { email: session.email, displayName: session.displayName },
      memberships: session.memberships.map((m) => ({
        communityId: String(m.community_id),
        communityName: m.community_name,
        role: m.role
      })),
      csrfToken: csrfTokenFor(context.sessionSecret, res.locals.sessionToken as string)
    }
  });
};

export const signOutController = (context: AuthContext) => async (_req: Request, res: Response) => {
  const token = res.locals.sessionToken as string;
  await revokeSession(context.db, hashSessionToken(token), toSqlDateTime(context.now()));
  clearSessionCookie(res);
  res.status(204).end();
};
