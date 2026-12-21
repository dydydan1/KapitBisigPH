import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import type { DbHandle } from '../../src/db/pool';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';
import type { Fixtures } from '../helpers/testDatabase';

// These run against the local kapitbisigph_test database only. Without
// TEST_DATABASE_URL they are skipped. A TEST_DATABASE_URL that fails the safety
// check makes beforeAll throw, so the run fails before any data is touched.
describe.skipIf(testTarget.status === 'skip')('visibility against the real database', () => {
  let handle: DbHandle;
  let fixtures: Fixtures;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    ({ handle, fixtures } = await resetTestDatabase());
    app = createApp({ enableRequestLogging: false, db: handle.db, rateLimit: false });
  });
  afterAll(async () => {
    await handle?.close();
  });

  const titles = (body: { data: { title: string }[] }) => body.data.map((item) => item.title);

  describe.each([
    { kind: 'requests', word: 'Rice request', filter: 'status=published', other: 'status=matched' },
    { kind: 'offers', word: 'Rice offer', filter: 'type=goods', other: 'type=skills' }
  ])('$kind', ({ kind, word, filter, other }) => {
    const get = (query = '') => request(app).get(`/api/v1/${kind}${query}`);

    it('lists only the approved listing, never pending or rejected', async () => {
      const response = await get();
      expect(response.status).toBe(200);
      expect(titles(response.body)).toContain(`${word} approved`);
      expect(titles(response.body)).not.toContain(`${word} pending_review`);
      expect(titles(response.body)).not.toContain(`${word} rejected`);
    });

    it('hides them from search text too', async () => {
      const response = await get('?q=rice');
      expect(titles(response.body)).toEqual([`${word} approved`]);
    });

    it('hides them after category, community and type filters', async () => {
      const { categoryId, communityIds } = fixtures;
      for (const query of [
        `?category=${categoryId('food-essentials')}`,
        `?community=${communityIds.a}`,
        `?${filter}`,
        `?q=rice&category=${categoryId('food-essentials')}&community=${communityIds.a}&${filter}`
      ]) {
        const response = await get(query);
        expect(titles(response.body), query).toEqual([`${word} approved`]);
      }
    });

    it('counts only approved listings in the page total', async () => {
      const everything = await get();
      expect(everything.body.page.total).toBe(2);
      const search = await get('?q=rice');
      expect(search.body.page).toEqual({ page: 1, pageSize: 12, total: 1 });
    });

    it('keeps the total honest across page boundaries', async () => {
      const first = await get('?pageSize=1&page=1');
      const second = await get('?pageSize=1&page=2');
      const beyond = await get('?pageSize=1&page=3');
      expect(first.body.data).toHaveLength(1);
      expect(second.body.data).toHaveLength(1);
      expect(beyond.body.data).toHaveLength(0);
      for (const response of [first, second, beyond]) {
        expect(response.body.page.total).toBe(2);
      }
      expect(first.body.data[0].id).not.toBe(second.body.data[0].id);
    });

    it('orders newest first', async () => {
      const response = await get();
      expect(titles(response.body)).toEqual([`${word} approved`, expect.stringContaining('100%')]);
    });

    it('returns a hidden listing from the detail endpoint as 404, the same as a missing one', async () => {
      const table = kind === 'requests' ? 'assistance_requests' : 'assistance_offers';
      const label = kind === 'requests' ? 'Request' : 'Offer';
      const rows = await handle.db.query<{ id: number; review_state: string }>(
        `SELECT id, review_state FROM ${table} WHERE title LIKE ?`,
        [`${word}%`]
      );
      expect(rows.map((row) => row.review_state).sort()).toEqual(['approved', 'pending_review', 'rejected']);

      for (const row of rows) {
        const response = await request(app).get(`/api/v1/${kind}/${row.id}`);
        if (row.review_state === 'approved') {
          expect(response.status).toBe(200);
        } else {
          expect(response.status).toBe(404);
          expect(response.body).toEqual({ error: { code: 'not_found', message: `${label} not found.` } });
        }
      }
      const missing = await request(app).get(`/api/v1/${kind}/999999`);
      expect(missing.body).toEqual({ error: { code: 'not_found', message: `${label} not found.` } });
    });

    it('filters by the status or type column', async () => {
      expect(titles((await get(`?${other}`)).body)).toEqual([expect.stringContaining('100%')]);
    });

    it('never returns review state in a response', async () => {
      const list = await get();
      const first = list.body.data[0] as { id: string };
      const detail = await request(app).get(`/api/v1/${kind}/${first.id}`);
      for (const body of [list.body, detail.body]) {
        expect(JSON.stringify(body)).not.toMatch(/review|pending|rejected/);
      }
    });

    it('matches % and _ only as literal characters', async () => {
      expect((await get('?q=%25')).body.page.total).toBe(1);
      expect((await get('?q=_')).body.page.total).toBe(1);
      expect((await get('?q=discount_')).body.page.total + (await get('?q=free_')).body.page.total).toBe(1);
      expect((await get('?q=%25%25')).body.page.total).toBe(0);
      expect((await get('?q=r_ce')).body.page.total).toBe(0);
      expect((await get('?q=ri%25ce')).body.page.total).toBe(0);
    });

    it('treats quotes and SQL fragments in search text as plain text', async () => {
      const response = await get(`?q=${encodeURIComponent("x' OR '1'='1")}`);
      expect(response.status).toBe(200);
      expect(response.body.data).toEqual([]);
    });

    it('searches without regard to case', async () => {
      expect((await get('?q=RICE')).body.page.total).toBe(1);
    });
  });

  it('returns ids as text and exposes both category id and code', async () => {
    const response = await request(app).get('/api/v1/categories');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(6);
    const education = response.body.data.find((item: { code: string }) => item.code === 'education');
    expect(education).toEqual({
      id: String(fixtures.categoryId('education')),
      code: 'education',
      label: 'Education'
    });
  });

  it('filters by the numeric category id looked up from its code', async () => {
    const id = fixtures.categoryId('education');
    const requests = await request(app).get(`/api/v1/requests?category=${id}`);
    expect(requests.body.data).toHaveLength(1);
    expect(requests.body.data[0].category).toEqual({ id: String(id), code: 'education', label: 'Education' });
    expect((await request(app).get('/api/v1/requests?category=999999')).body.data).toEqual([]);
  });

  it('lists every community with no counts', async () => {
    const response = await request(app).get('/api/v1/communities');
    expect(response.body.data.map((item: { name: string }) => item.name)).toEqual([
      'Test Barangay A',
      'Test Barangay B'
    ]);
    expect(Object.keys(response.body.data[0]).sort()).toEqual(['city', 'id', 'name', 'province']);
  });

  it('gives each listing a nested category and community', async () => {
    const response = await request(app).get('/api/v1/offers?type=skills');
    expect(response.body.data[0]).toMatchObject({
      type: 'skills',
      availability: 'Evenings',
      quantityLimit: null,
      details: null,
      category: { code: 'education' },
      community: { name: 'Test Barangay B', city: 'Test City', province: 'Test Province' }
    });
    expect(response.body.data[0].createdAt).toBe('2026-01-01T09:00:00.000Z');
  });
});
