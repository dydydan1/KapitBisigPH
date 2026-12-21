import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError';

// Runs after all routes. Turns an unmatched request into a 404 HttpError.
export function notFound(req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, 'not_found', `No route for ${req.method} ${req.path}.`));
}
