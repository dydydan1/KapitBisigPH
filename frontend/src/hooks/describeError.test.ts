import { describe, expect, it } from 'vitest';
import { ApiError } from '../services/apiClient';
import { describeError } from './useApiResource';

describe('describeError', () => {
  it('explains a rate limit in plain words', () => {
    expect(describeError(new ApiError(429, 'rate_limited', 'x'))).toEqual({
      status: 429,
      message: 'Too many requests right now. Please wait a moment and try again.'
    });
  });

  it('keeps the 404 status so detail pages can show "not found"', () => {
    expect(describeError(new ApiError(404, 'not_found', 'x')).status).toBe(404);
  });

  it('does not show the server wording for other failures', () => {
    const result = describeError(new ApiError(500, 'internal_error', 'secret detail'));
    expect(result.status).toBe(500);
    expect(result.message).not.toContain('secret');
  });

  it('explains a network failure', () => {
    expect(describeError(new TypeError('Failed to fetch'))).toEqual({
      status: null,
      message: 'The service could not be reached. Check your connection and try again.'
    });
  });
});
