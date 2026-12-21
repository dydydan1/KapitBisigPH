import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiClient';
import { fetchHealth } from './healthService';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchHealth', () => {
  it('returns the health response on success', async () => {
    const body = { status: 'ok', service: 'kapit-bisig-api', uptimeSeconds: 3, timestamp: 't' };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => body }));

    await expect(fetchHealth()).resolves.toEqual(body);
    expect(fetch).toHaveBeenCalledWith('/api/v1/health', expect.any(Object));
  });

  it('throws an ApiError with the server error code', async () => {
    const body = { error: { code: 'not_found', message: 'No route.' } };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => body })
    );

    await expect(fetchHealth()).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'not_found'
    });
    await expect(fetchHealth()).rejects.toBeInstanceOf(ApiError);
  });
});
