import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError';

interface ErrorBody {
  error: {
    code: string;
    message: string;
  };
}

// Centralized error handling. Known errors keep their status and message.
// Anything else becomes a generic 500, and its details are logged, not returned.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // Express identifies error handlers by their four arguments.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message } };
    res.status(err.statusCode).json(body);
    return;
  }

  // express.json() rejects a malformed or oversized body. That is the caller's mistake.
  const { type, status } = (err ?? {}) as { type?: unknown; status?: unknown };
  if (typeof type === 'string' && typeof status === 'number' && status >= 400 && status < 500) {
    const body: ErrorBody = { error: { code: 'invalid_body', message: 'The request body could not be read.' } };
    res.status(status).json(body);
    return;
  }

  console.error('Unhandled error:', err);
  const body: ErrorBody = {
    error: { code: 'internal_error', message: 'An unexpected error occurred.' }
  };
  res.status(500).json(body);
}
