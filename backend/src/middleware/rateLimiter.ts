import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { RateLimitConfig } from '../config/rateLimit';
import { HttpError } from '../utils/httpError';

// A small fixed-window limiter, counted per client address, kept in this
// process's memory.
// shortcut: counts are per server instance and reset on restart, move to a shared
// store if the API ever runs on more than one instance.
// The client address is the socket address. Do not turn on Express's "trust proxy"
// until Railway's proxy setup is verified, or a visitor could fake an address.
export function createRateLimiter(
  config: RateLimitConfig,
  now: () => number = Date.now
): RequestHandler {
  const windowMs = config.windowSeconds * 1000;
  const windows = new Map<string, { start: number; count: number }>();
  let lastSweep = now();

  return (req: Request, res: Response, next: NextFunction): void => {
    const current = now();

    // Drop expired entries once per window so the map cannot grow without limit.
    if (current - lastSweep >= windowMs) {
      for (const [key, entry] of windows) {
        if (current - entry.start >= windowMs) {
          windows.delete(key);
        }
      }
      lastSweep = current;
    }

    const key = req.ip ?? 'unknown';
    let entry = windows.get(key);
    if (!entry || current - entry.start >= windowMs) {
      entry = { start: current, count: 0 };
      windows.set(key, entry);
    }
    entry.count += 1;

    if (entry.count > config.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((entry.start + windowMs - current) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new HttpError(429, 'rate_limited', 'Too many requests. Please wait a moment and try again.'));
      return;
    }
    next();
  };
}
