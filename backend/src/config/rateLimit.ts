export interface RateLimitConfig {
  windowSeconds: number;
  maxRequests: number;
}

export const DEFAULT_RATE_LIMIT: RateLimitConfig = { windowSeconds: 60, maxRequests: 60 };

function parsePositiveInt(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined || value === '') {
    return fallback;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive whole number. Received "${value}".`);
  }
  return parsed;
}

export function loadRateLimitConfig(env: NodeJS.ProcessEnv = process.env): RateLimitConfig {
  return {
    windowSeconds: parsePositiveInt(
      'RATE_LIMIT_WINDOW_SECONDS',
      env.RATE_LIMIT_WINDOW_SECONDS,
      DEFAULT_RATE_LIMIT.windowSeconds
    ),
    maxRequests: parsePositiveInt(
      'RATE_LIMIT_MAX_REQUESTS',
      env.RATE_LIMIT_MAX_REQUESTS,
      DEFAULT_RATE_LIMIT.maxRequests
    )
  };
}
