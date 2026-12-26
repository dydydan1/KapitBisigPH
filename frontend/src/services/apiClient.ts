import type { ApiErrorBody } from '../types/api';

export const API_BASE_PATH = '/api/v1';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// A lost session or role changes what the screen may show, so the server is asked again.
export const needsSessionCheck = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 401 || error.status === 403);

async function apiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
  return new ApiError(
    response.status,
    body?.error.code ?? 'unknown_error',
    body?.error.message ?? `Request failed with status ${response.status}.`
  );
}

// Small wrapper around fetch for JSON GET requests. Business endpoints will
// reuse it, so error handling lives in one place.
export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE_PATH}${path}`, {
    headers: { Accept: 'application/json' },
    signal
  });

  if (!response.ok) {
    throw await apiError(response);
  }

  return (await response.json()) as T;
}

// State-changing requests. The CSRF token is needed once signed in. It is kept in memory only.
export async function postJson<T>(
  path: string,
  body: object = {},
  csrfToken?: string,
  method: 'POST' | 'PUT' = 'POST'
): Promise<T> {
  const response = await fetch(`${API_BASE_PATH}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw await apiError(response);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
