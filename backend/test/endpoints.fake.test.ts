import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createFakeDb, listingRow } from './helpers/fakeDb';
import type { RecordedQuery } from './helpers/fakeDb';

function appWith(answer?: (query: RecordedQuery) => unknown[]) {
  const fake = createFakeDb(answer);
  const app = createApp({ enableRequestLogging: false, db: fake.db, rateLimit: false });
  return { app, ...fake };
}

const APPROVED = "r.review_state = 'approved'";

describe('every public listing query uses the approval rule', () => {
  it('applies it to list, count and detail queries for requests and offers', async () => {
    const { app, queries } = appWith((query) =>
      query.sql.includes('COUNT(*)') ? [{ total: 1 }] : [listingRow()]
    );

    await request(app).get('/api/v1/requests?q=rice&category=1&community=2&status=matched');
    await request(app).get('/api/v1/requests/7');
    await request(app).get('/api/v1/offers?q=rice&category=1&community=2&type=goods');
    await request(app).get('/api/v1/offers/7');

    const listingQueries = queries.filter((query) => /assistance_(requests|offers)/.test(query.sql));
    expect(listingQueries).toHaveLength(6);
    for (const query of listingQueries) {
      expect(query.sql).toContain(APPROVED);
    }
  });

  it('only ever sends SELECT statements', async () => {
    const { app, queries } = appWith(() => [listingRow()]);
    for (const path of ['communities', 'categories', 'requests', 'requests/7', 'offers', 'offers/7']) {
      await request(app).get(`/api/v1/${path}`);
    }
    expect(queries.length).toBeGreaterThan(0);
    for (const query of queries) {
      expect(query.sql.trim().toUpperCase().startsWith('SELECT')).toBe(true);
    }
  });
});

describe('GET /api/v1/requests', () => {
  it('returns the list shape with nested category and community, and no review state', async () => {
    const { app } = appWith((query) =>
      query.sql.includes('COUNT(*)')
        ? [{ total: 25 }]
        : [listingRow({ id: 9, quantity: '3 sets', details: 'Used is fine', review_state: 'approved' })]
    );

    const response = await request(app).get('/api/v1/requests?page=2&pageSize=10');

    expect(response.status).toBe(200);
    expect(response.body.page).toEqual({ page: 2, pageSize: 10, total: 25 });
    expect(response.body.data[0]).toEqual({
      id: '9',
      title: 'A title',
      description: 'A description',
      details: 'Used is fine',
      createdAt: '2026-12-01T08:30:00.000Z',
      category: { id: '3', code: 'education', label: 'Education' },
      community: { id: '2', name: 'Sample Barangay B', city: 'Sample City', province: 'Sample Province' },
      quantity: '3 sets',
      status: 'published'
    });
    expect(JSON.stringify(response.body)).not.toMatch(/review_state|reviewState|pending|rejected/);
  });

  it('builds the filters as bound parameters in a fixed order', async () => {
    const { app, queries } = appWith();
    await request(app).get('/api/v1/requests?q=rice&category=4&community=2&status=matched&page=3&pageSize=5');

    const [list] = queries;
    expect(list?.params).toEqual(['%rice%', '%rice%', 4, 2, 'matched']);
    expect(list?.sql).toContain('ORDER BY r.created_at DESC, r.id DESC LIMIT 5 OFFSET 10');
    expect(list?.sql).not.toContain('rice');
  });

  it('binds search text as a parameter and escapes % and _', async () => {
    const { app, queries } = appWith();
    await request(app).get(`/api/v1/requests?q=${encodeURIComponent("100%_a' OR 1=1 --")}`);

    const [list] = queries;
    expect(list?.params[0]).toBe("%100!%!_a' OR 1=1 --%");
    expect(list?.sql).not.toContain('OR 1=1');
    expect(list?.sql).toContain("ESCAPE '!'");
  });

  it('answers an empty page with total 0', async () => {
    const { app } = appWith();
    const response = await request(app).get('/api/v1/requests');
    expect(response.body).toEqual({ data: [], page: { page: 1, pageSize: 12, total: 0 } });
  });

  it.each([
    '?category=abc',
    '?community=0',
    '?status=nope',
    '?page=0',
    '?pageSize=51',
    `?q=${'a'.repeat(101)}`
  ])('answers %s with a 400 and never reaches the database', async (query) => {
    const { app, queries } = appWith();
    const response = await request(app).get(`/api/v1/requests${query}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('validation_error');
    expect(queries).toHaveLength(0);
  });
});

describe('GET /api/v1/requests/:id', () => {
  it('returns one request', async () => {
    const { app } = appWith(() => [listingRow({ id: 7 })]);
    const response = await request(app).get('/api/v1/requests/7');
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe('7');
  });

  it.each(['abc', '0', '-1', '1.5'])('answers a malformed id %s with 404 and no query', async (id) => {
    const { app, queries } = appWith(() => [listingRow()]);
    const response = await request(app).get(`/api/v1/requests/${id}`);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('not_found');
    expect(queries).toHaveLength(0);
  });

  it('answers an id with no visible row with the same 404', async () => {
    const { app } = appWith(() => []);
    const response = await request(app).get('/api/v1/requests/7');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: { code: 'not_found', message: 'Request not found.' } });
  });
});

describe('GET /api/v1/offers', () => {
  it('returns the offer shape, with type, availability and quantityLimit', async () => {
    const { app } = appWith((query) =>
      query.sql.includes('COUNT(*)')
        ? [{ total: '1' }]
        : [listingRow({ id: 4, offer_type: 'skills', availability: 'Evenings', quantity_limit: 'Up to 6' })]
    );

    const response = await request(app).get('/api/v1/offers?type=skills');

    expect(response.status).toBe(200);
    expect(response.body.page.total).toBe(1);
    expect(response.body.data[0]).toMatchObject({
      id: '4',
      type: 'skills',
      availability: 'Evenings',
      quantityLimit: 'Up to 6',
      details: null
    });
    expect(response.body.data[0]).not.toHaveProperty('status');
    expect(JSON.stringify(response.body)).not.toMatch(/review_state|reviewState/);
  });

  it('filters by the offer type column', async () => {
    const { app, queries } = appWith();
    await request(app).get('/api/v1/offers?type=goods');
    expect(queries[0]?.sql).toContain('r.offer_type = ?');
    expect(queries[0]?.params).toEqual(['goods']);
  });

  it('rejects an unknown type', async () => {
    const { app } = appWith();
    expect((await request(app).get('/api/v1/offers?type=money')).status).toBe(400);
  });

  it('answers a hidden or missing offer with 404', async () => {
    const { app } = appWith(() => []);
    expect((await request(app).get('/api/v1/offers/3')).status).toBe(404);
  });
});

describe('GET /api/v1/communities and /categories', () => {
  it('returns every community with no counts', async () => {
    const { app } = appWith(() => [{ id: 2, name: 'Sample Barangay B', city: 'Sample City', province: 'Sample Province' }]);
    const response = await request(app).get('/api/v1/communities');
    expect(response.body).toEqual({
      data: [{ id: '2', name: 'Sample Barangay B', city: 'Sample City', province: 'Sample Province' }]
    });
  });

  it('returns active categories with id, code and label', async () => {
    const { app, queries } = appWith(() => [{ id: 3, code: 'education', name: 'Education' }]);
    const response = await request(app).get('/api/v1/categories');
    expect(response.body).toEqual({ data: [{ id: '3', code: 'education', label: 'Education' }] });
    expect(queries[0]?.sql).toContain('active = 1');
    expect(queries[0]?.sql).not.toMatch(/assistance_/);
  });
});

describe('failures', () => {
  it('turns a database error into a generic 500 without details', async () => {
    const app = createApp({
      enableRequestLogging: false,
      rateLimit: false,
      db: {
        async query() {
          throw new Error('connect ECONNREFUSED secret-host:3306');
        }
      }
    });
    const quiet = console.error;
    console.error = () => undefined;
    try {
      const response = await request(app).get('/api/v1/requests');
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        error: { code: 'internal_error', message: 'An unexpected error occurred.' }
      });
    } finally {
      console.error = quiet;
    }
  });

  it('fails the data endpoints, but not /health, when no database is configured', async () => {
    const app = createApp({ enableRequestLogging: false, rateLimit: false });
    const quiet = console.error;
    console.error = () => undefined;
    try {
      expect((await request(app).get('/api/v1/categories')).status).toBe(500);
    } finally {
      console.error = quiet;
    }
    expect((await request(app).get('/api/v1/health')).status).toBe(200);
  });

  it('does not accept writes', async () => {
    const { app } = appWith();
    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      expect((await request(app)[method]('/api/v1/requests')).status).toBe(404);
    }
  });
});
