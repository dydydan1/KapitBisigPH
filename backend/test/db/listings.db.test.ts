import type { Connection, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../src/services/password';
import { accountUrl, authApp, connect, PASSWORD } from '../helpers/authApp';
import type { Signed } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('member requests and offers, and coordinator review', () => {
  let admin: Connection;
  let closeReads: () => Promise<void>;
  let a: number;
  let b: number;
  let category: number;
  let passwordHash: string;
  let t: ReturnType<typeof authApp>;
  let member: Signed;
  let other: Signed;
  let coord: Signed;
  let outsider: Signed;

  async function addUser(email: string, communityId: number, role: 'member' | 'coordinator') {
    await admin.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
    const [rows] = await admin.execute<RowDataPacket[]>('SELECT id FROM users WHERE email = ?', [email]);
    await admin.execute('INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [rows[0]!.id, email]);
    await admin.execute('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)', [
      communityId,
      rows[0]!.id,
      role
    ]);
  }

  async function signIn(email: string): Promise<Signed> {
    const response = await t.post('/auth/sign-in', { email, password: PASSWORD }).expect(200);
    const cookie = String(response.headers['set-cookie']![0]).split(';')[0]!;
    const session = await request(t.app).get('/api/v1/auth/session').set('Cookie', cookie).expect(200);
    return { cookie, csrf: session.body.data.csrfToken as string };
  }

  const get = (who: Signed, path: string) => request(t.app).get(`/api/v1${path}`).set('Cookie', who.cookie);
  const post = (who: Signed, path: string, body: object = {}) =>
    t.post(path, body).set('Cookie', who.cookie).set('X-CSRF-Token', who.csrf);
  const put = (who: Signed, path: string, body: object) =>
    request(t.app)
      .put(`/api/v1${path}`)
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', who.cookie)
      .set('X-CSRF-Token', who.csrf)
      .send(body);
  const publicGet = (path: string) => request(t.app).get(`/api/v1${path}`);

  const bodies = {
    requests: () => ({
      communityId: String(a),
      categoryId: String(category),
      title: 'Zebra school bags',
      description: 'Two bags needed',
      quantity: '2'
    }),
    offers: () => ({
      communityId: String(a),
      categoryId: String(category),
      offerType: 'goods',
      title: 'Zebra rice sacks',
      description: 'Rice to share',
      availability: 'Weekends'
    })
  };

  beforeAll(async () => {
    const reset = await resetTestDatabase();
    closeReads = reset.handle.close;
    ({ a, b } = reset.fixtures.communityIds);
    category = reset.fixtures.categoryId('education');
    admin = await connect(process.env.TEST_DATABASE_URL ?? '');
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    await admin.query('DELETE FROM assistance_requests WHERE owner_membership_id IS NOT NULL');
    await admin.query('DELETE FROM assistance_offers WHERE owner_membership_id IS NOT NULL');
    for (const table of ['notifications', 'sessions', 'invitations', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    t = authApp(accountUrl('TEST_AUTH_DATABASE_URL'));
    await addUser('member@example.test', a, 'member');
    await addUser('other@example.test', a, 'member');
    await addUser('coord@example.test', a, 'coordinator');
    await addUser('outsider@example.test', b, 'coordinator');
    member = await signIn('member@example.test');
    other = await signIn('other@example.test');
    coord = await signIn('coord@example.test');
    outsider = await signIn('outsider@example.test');
  });

  afterEach(async () => {
    await t.close();
  });
  afterAll(async () => {
    // Leave no owned rows behind for the other test files' cleanup.
    await admin?.query('DELETE FROM assistance_requests WHERE owner_membership_id IS NOT NULL');
    await admin?.query('DELETE FROM assistance_offers WHERE owner_membership_id IS NOT NULL');
    await admin?.end();
    await closeReads?.();
  });

  describe.each(['requests', 'offers'] as const)('%s', (kind) => {
    const create = async (who: Signed = member) =>
      (await post(who, `/my/${kind}`, bodies[kind]()).expect(201)).body.data;
    const queue = `/communities/:id/moderation/${kind}`;
    const review = (path = '') => queue.replace(':id', String(a)) + path;
    const approve = (id: string, revision: number) => post(coord, review(`/${id}/approve`), { revision });
    const publicTitles = async () =>
      (await publicGet(`/${kind}?q=Zebra`).expect(200)).body.data.map((item: { title: string }) => item.title);

    it('are pending and hidden until a coordinator approves', async () => {
      const item = await create();
      expect(item).toMatchObject({ reviewState: 'pending_review', withdrawn: false, revision: 1 });
      expect(await publicTitles()).toEqual([]);
      await publicGet(`/${kind}/${item.id}`).expect(404);

      const pending = await get(coord, review()).expect(200);
      const found = pending.body.data.find((row: { id: string }) => row.id === item.id);
      expect(found).toMatchObject({ submittedBy: 'member@example.test', isOwn: false });
      expect(JSON.stringify(found)).not.toMatch(/password|owner_membership|email"/);

      await approve(item.id, 1).expect(204);
      expect(await publicTitles()).toEqual([item.title]);
      const detail = await publicGet(`/${kind}/${item.id}`).expect(200);
      expect(JSON.stringify(detail.body)).not.toMatch(/review|owner|submitted|revision|withdrawn/i);
      expect((await publicGet(`/${kind}?q=Zebra`)).body.page.total).toBe(1);
      await approve(item.id, 1).expect(409);
      const reviewed = await get(coord, review('?state=reviewed')).expect(200);
      expect(reviewed.body.data.map((row: { id: string }) => row.id)).toContain(item.id);
    });

    it('stay hidden when rejected', async () => {
      const item = await create();
      await post(coord, review(`/${item.id}/reject`), { revision: 1 }).expect(204);
      expect(await publicTitles()).toEqual([]);
      await publicGet(`/${kind}/${item.id}`).expect(404);
      expect((await get(member, `/my/${kind}/${item.id}`)).body.data.reviewState).toBe('rejected');
    });

    it('go back to review when edited, and a stale approval is refused', async () => {
      const item = await create();
      await approve(item.id, 1).expect(204);
      const edited = await put(member, `/my/${kind}/${item.id}`, { ...bodies[kind](), title: 'Zebra new text' });
      expect(edited.status).toBe(200);
      expect(edited.body.data).toMatchObject({ reviewState: 'pending_review', revision: 2 });
      expect(await publicTitles()).toEqual([]);
      const stale = await approve(item.id, 1).expect(409);
      expect(stale.body.error.code).toBe('changed');
      await approve(item.id, 2).expect(204);
      expect(await publicTitles()).toEqual(['Zebra new text']);
    });

    it('leave public pages when withdrawn, for good', async () => {
      const item = await create();
      await approve(item.id, 1).expect(204);
      await post(member, `/my/${kind}/${item.id}/withdraw`).expect(204);
      expect(await publicTitles()).toEqual([]);
      await publicGet(`/${kind}/${item.id}`).expect(404);
      await post(member, `/my/${kind}/${item.id}/withdraw`).expect(409);
      await put(member, `/my/${kind}/${item.id}`, bodies[kind]()).expect(409);
      expect((await get(member, `/my/${kind}`)).body.data).toEqual([expect.objectContaining({ withdrawn: true })]);

      const waiting = await create();
      await post(member, `/my/${kind}/${waiting.id}/withdraw`).expect(204);
      await approve(waiting.id, 1).expect(409);
      // The unowned fixture row stays in the queue. The withdrawn one must not.
      const queued = (await get(coord, review())).body.data.map((row: { id: string }) => row.id);
      expect(queued).not.toContain(waiting.id);
    });

    it('cannot be read, edited or withdrawn by anyone else', async () => {
      const item = await create();
      for (const who of [other, coord, outsider]) {
        await get(who, `/my/${kind}/${item.id}`).expect(404);
        await put(who, `/my/${kind}/${item.id}`, bodies[kind]()).expect(404);
        await post(who, `/my/${kind}/${item.id}/withdraw`).expect(404);
        expect((await get(who, `/my/${kind}`)).body.page.total).toBe(0);
      }
    });

    it('can be reviewed only by a coordinator of their community', async () => {
      const item = await create();
      for (const who of [member, other, outsider]) {
        await get(who, review()).expect(403);
        await get(who, review(`/${item.id}`)).expect(403);
        await post(who, review(`/${item.id}/approve`), { revision: 1 }).expect(403);
      }
      // Their own community's address does not reach another community's listing.
      const theirs = queue.replace(':id', String(b));
      await get(outsider, `${theirs}/${item.id}`).expect(404);
      await post(outsider, `${theirs}/${item.id}/approve`, { revision: 1 }).expect(404);
      expect((await get(outsider, theirs)).body.data).toEqual([]);
    });

    it('cannot be approved by their own author', async () => {
      const item = await create(coord);
      const response = await approve(item.id, 1).expect(403);
      expect(response.body.error.code).toBe('own_submission');
      expect(await publicTitles()).toEqual([]);
    });

    it('take the owner, community and review state from the session, not the body', async () => {
      await post(member, `/my/${kind}`, { ...bodies[kind](), communityId: String(b) }).expect(403);
      const response = await post(member, `/my/${kind}`, {
        ...bodies[kind](),
        reviewState: 'approved',
        review_state: 'approved',
        owner_membership_id: 1,
        userId: 1,
        status: 'completed'
      }).expect(201);
      expect(response.body.data.reviewState).toBe('pending_review');
      expect(response.body.data.status).toBe(kind === 'requests' ? 'published' : null);
      expect(await publicTitles()).toEqual([]);
    });

    it('refuse invalid input', async () => {
      const bad = [
        { title: '' },
        { title: 'x'.repeat(121) },
        { description: 'x'.repeat(1001) },
        { details: 'x'.repeat(501) },
        { categoryId: '999999' },
        { categoryId: { id: 1 } },
        kind === 'requests' ? { quantity: 'x'.repeat(81) } : { offerType: 'money' }
      ];
      for (const change of bad) {
        const response = await post(member, `/my/${kind}`, { ...bodies[kind](), ...change });
        expect([change, response.status]).toEqual([change, 400]);
      }
      expect((await get(member, `/my/${kind}`)).body.page.total).toBe(0);
    });

    it('need a session, the Origin and the CSRF token to change anything', async () => {
      const item = await create();
      await publicGet(`/my/${kind}`).expect(401);
      await publicGet(review()).expect(401);
      await t.post(`/my/${kind}`, bodies[kind]()).expect(401);
      await post({ ...member, csrf: 'wrong' }, `/my/${kind}`, bodies[kind]()).expect(403);
      await post({ ...member, csrf: other.csrf }, `/my/${kind}/${item.id}/withdraw`).expect(403);
      await post({ ...coord, csrf: 'wrong' }, review(`/${item.id}/approve`), { revision: 1 }).expect(403);
      await put(member, `/my/${kind}/${item.id}`, bodies[kind]()).set('Origin', 'http://evil.test').expect(403);
    });

    it('are refused after the member is removed', async () => {
      const item = await create();
      await admin.query(
        "UPDATE community_members m JOIN users u ON u.id = m.user_id SET m.membership_status = 'revoked' WHERE u.email = 'member@example.test'"
      );
      await put(member, `/my/${kind}/${item.id}`, bodies[kind]()).expect(404);
      await post(member, `/my/${kind}`, bodies[kind]()).expect(403);
    });
  });

  it('limit submissions to thirty an hour', async () => {
    for (let i = 0; i < 30; i += 1) await post(member, '/my/requests', bodies.requests()).expect(201);
    await post(member, '/my/requests', bodies.requests()).expect(429);
    await post(other, '/my/requests', bodies.requests()).expect(201);
  });

  describe.skipIf(!process.env.TEST_AUTH_DATABASE_URL)('the API account grants', () => {
    it('refuse deleting, inserting approved rows and changing owners', async () => {
      const api = await connect(accountUrl('TEST_AUTH_DATABASE_URL'));
      try {
        for (const table of ['assistance_requests', 'assistance_offers']) {
          for (const sql of [
            `DELETE FROM ${table}`,
            `UPDATE ${table} SET owner_membership_id = 1`,
            `UPDATE ${table} SET community_id = 1`,
            `INSERT INTO ${table} (title, review_state) VALUES ('x', 'approved')`
          ]) {
            await expect(api.query(sql), sql).rejects.toThrow(/denied/i);
          }
        }
        await expect(api.query("UPDATE categories SET name = 'x'")).rejects.toThrow(/denied/i);
      } finally {
        await api.end();
      }
    });
  });
});
