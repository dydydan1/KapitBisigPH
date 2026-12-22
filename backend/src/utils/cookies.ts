import type { Request, Response } from 'express';

export const SESSION_COOKIE = '__Host-kb_session';
const ATTRIBUTES = 'Path=/; HttpOnly; Secure; SameSite=Lax';

export function readSessionCookie(req: Request): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === SESSION_COOKIE) {
      return value.join('=') || undefined;
    }
  }
  return undefined;
}

export function setSessionCookie(res: Response, token: string, maxAgeMs: number): void {
  res.append('Set-Cookie', `${SESSION_COOKIE}=${token}; ${ATTRIBUTES}; Max-Age=${Math.floor(maxAgeMs / 1000)}`);
}

export function clearSessionCookie(res: Response): void {
  res.append('Set-Cookie', `${SESSION_COOKIE}=; ${ATTRIBUTES}; Max-Age=0`);
}
