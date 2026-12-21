import type { NextFunction, Request, Response } from 'express';

// Logs one line per request: method, path, status and duration.
// Query strings are not logged, because they can carry personal data.
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startedAt = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    // originalUrl keeps the full path even after routers strip their base path.
    const path = req.originalUrl.split('?')[0];
    console.log(`${req.method} ${path} ${res.statusCode} ${durationMs.toFixed(1)}ms`);
  });
  next();
}
