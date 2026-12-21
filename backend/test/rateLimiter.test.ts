import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { errorHandler } from '../src/middleware/errorHandler';
import { createRateLimiter } from '../src/middleware/rateLimiter';
import { createFakeDb } from './helpers/fakeDb';

function appWithLimiter(maxRequests: number, windowSeconds: number, clock: { now: number }) {
  const app = express();
  app.use(createRateLimiter({ maxRequests, windowSeconds }, () => clock.now));
  app.get('/ping', (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

describe('createRateLimiter', () => {
  it('allows the limit, then answers 429 with Retry-After', async () => {
    const clock = { now: 1_000_000 };
    const app = appWithLimiter(2, 60, clock);

    expect((await request(app).get('/ping')).status).toBe(200);
    expect((await request(app).get('/ping')).status).toBe(200);

    clock.now += 10_000;
    const blocked = await request(app).get('/ping');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('rate_limited');
    expect(blocked.headers['retry-after']).toBe('50');
  });

  it('starts a fresh window once the old one ends', async () => {
    const clock = { now: 5_000 };
    const app = appWithLimiter(1, 30, clock);

    expect((await request(app).get('/ping')).status).toBe(200);
    expect((await request(app).get('/ping')).status).toBe(429);

    clock.now += 30_000;
    expect((await request(app).get('/ping')).status).toBe(200);
  });
});

describe('rate limit on the API', () => {
  it('limits data endpoints but never /health', async () => {
    const { db } = createFakeDb();
    const app = createApp({ enableRequestLogging: false, db, rateLimit: { windowSeconds: 60, maxRequests: 2 } });

    expect((await request(app).get('/api/v1/categories')).status).toBe(200);
    expect((await request(app).get('/api/v1/communities')).status).toBe(200);
    const blocked = await request(app).get('/api/v1/requests');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();

    for (let i = 0; i < 5; i += 1) {
      expect((await request(app).get('/api/v1/health')).status).toBe(200);
    }
  });

  it('can be turned off for tests', async () => {
    const { db } = createFakeDb();
    const app = createApp({ enableRequestLogging: false, db, rateLimit: false });
    for (let i = 0; i < 70; i += 1) {
      expect((await request(app).get('/api/v1/categories')).status).toBe(200);
    }
  });
});
