import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AuthDb } from '../db/types';
import { loadSession, recordActivity } from '../services/sessions.service';
import type { Session } from '../services/sessions.service';
import { csrfTokenFor, sameToken } from '../services/tokens';
import { readSessionCookie } from '../utils/cookies';
import { HttpError } from '../utils/httpError';

// State-changing requests must come from the app itself. A missing Origin is refused.
export function requireOrigin(appOrigin: string): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    next(req.headers.origin === appOrigin ? undefined : new HttpError(403, 'bad_origin', 'Request refused.'));
  };
}

export const sessionOf = (res: Response): Session => res.locals.session as Session;

// Loads the signed-in user or answers 401. Afterwards, a 2xx or 4xx answer (other than
// 401 or a failed CSRF check) counts as activity and restarts the idle timeout.
export function requireSession(db: AuthDb, now: () => number): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const token = readSessionCookie(req);
    const load = token ? loadSession(db, token, now()) : Promise.resolve(undefined);
    load
      .then((session) => {
        if (!session) {
          throw new HttpError(401, 'not_signed_in', 'Please sign in.');
        }
        res.locals.session = session;
        res.locals.sessionToken = token;
        res.on('finish', () => {
          const status = res.statusCode;
          if (status >= 500 || status === 401 || res.locals.csrfFailed) return;
          recordActivity(db, session, now()).catch((error: unknown) => {
            console.error('Could not record session activity:', error);
          });
        });
        next();
      })
      .catch(next);
  };
}

// Runs after requireSession.
export function requireCsrf(sessionSecret: string): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const expected = csrfTokenFor(sessionSecret, res.locals.sessionToken as string);
    if (sameToken(expected, req.get('X-CSRF-Token') ?? '')) {
      next();
      return;
    }
    res.locals.csrfFailed = true;
    next(new HttpError(403, 'bad_csrf_token', 'Your page is out of date. Reload it and try again.'));
  };
}
