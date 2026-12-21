// Basic input-validation convention: small pure functions that return a value
// or throw an HttpError with status 400. Add new validators here as endpoints
// are introduced. No business validators exist yet.

import { HttpError } from './httpError';

export function requireString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new HttpError(400, 'validation_error', `${fieldName} must be a non-empty string.`);
  }
  return value.trim();
}
