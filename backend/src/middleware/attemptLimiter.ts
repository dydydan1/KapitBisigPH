import { HttpError } from '../utils/httpError';
import type { Response } from 'express';

// Fixed-window attempt counter in this process's memory, keyed by whatever the caller
// chooses. Counts reset on restart and are separate on each server instance.
// shortcut: single instance only, move to a shared store before running more than one.
export function createAttemptLimiter(maxAttempts: number, windowMs: number, now: () => number = Date.now) {
  const windows = new Map<string, { start: number; count: number }>();
  let lastSweep = now();

  return {
    // Counts one attempt, or throws 429. Counting before the work means parallel
    // requests cannot all slip under the limit.
    take(key: string, res: Response): void {
      const current = now();
      if (current - lastSweep >= windowMs) {
        for (const [k, entry] of windows) {
          if (current - entry.start >= windowMs) windows.delete(k);
        }
        lastSweep = current;
      }
      let entry = windows.get(key);
      if (!entry || current - entry.start >= windowMs) {
        entry = { start: current, count: 0 };
        windows.set(key, entry);
      }
      if (entry.count >= maxAttempts) {
        res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.start + windowMs - current) / 1000))));
        throw new HttpError(429, 'rate_limited', 'Too many attempts. Please wait and try again.');
      }
      entry.count += 1;
    },
    // Gives back an attempt that turned out not to count, such as a successful sign-in.
    refund(key: string): void {
      const entry = windows.get(key);
      if (entry && entry.count > 0) entry.count -= 1;
    }
  };
}
