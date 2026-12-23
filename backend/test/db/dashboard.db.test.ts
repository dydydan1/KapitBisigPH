import type { Connection, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../src/services/password';
import { accountUrl, authApp, connect, PASSWORD } from '../helpers/authApp';
import type { Signed } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('coordinator dashboard, directory and invitation list', () => {
  let admin: Connection;
  let closeReads: () => Promise<void>;
  let a: number;
  let b: number;
  let category: number;
  let passwordHash: string;
  let t: ReturnType<typeof authApp>;
  let member: Signed;
  let coord: Signed;
  let outsider: Signed;

  async function addUser(name: string, communityId: number, role = 'member', status = 'active') {
    const email = `${name.replace(/[^a-z]/gi, '').toLowerCase()}@example.test`;
    await admin.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
    const [rows] = await admin.execute<RowDataPacket[]>('SELECT id FROM users WHERE email = ?', [email]);
    await admin.execute('INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [rows[0]!.id, name]);
    await admin.execute(
      'INSERT INTO community_members (community_id, user_id, role, membership_status) VALUES (?, ?, ?, ?)',
      [communityId, rows[0]!.id, role, status]
    );
  }

  async function signIn(name: string): Promise<Signed> {
    const response = await t.post('/auth/sign-in', { email: `${name}@example.test`, password: PASSWORD }).expect(200);
    const cookie = String(response.headers['set-cookie']![0]).split(';')[0]!;
    const session = await request(t.app).get('/api/v1/auth/session').set('Cookie', cookie).expect(200);
    return { cookie, csrf: session.body.data.csrfToken as string };
  }

  const get = (who: Signed, path: string) => request(t.app).get(`/api/v1${path}`).set('Cookie', who.cookie);
  const post = (who: Signed, path: string, body: object = {}) =>
    t.post(path, body).set('Cookie', who.cookie).set('X-CSRF-Token', who.csrf);
  const dashboard = async () => (await get(coord, `/communities/${a}/dashboard`).expect(200)).body.data;
  const invite = async (email: string) =>
    (await post(coord, `/communities/${a}/invitations`, { email }).expect(201)).body.data;
  const members = async (query = '') => (await get(coord, `/communities/${a}/members${query}`).expect(200)).body;
  const names = async (query: string) =>
    (await members(query)).data.map((m: { displayName: string }) => m.displayName);

  const clear = async () => {
    for (const table of ['notifications', 'assistance_matches', 'invitations']) await admin.query(`DELETE FROM ${table}`);
    await admin.query('DELETE FROM assistance_requests WHERE owner_membership_id IS NOT NULL');
    await admin.query('DELETE FROM assistance_offers WHERE owner_membership_id IS NOT NULL');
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
    await clear();
    for (const table of ['sessions', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    t = authApp(accountUrl('TEST_AUTH_DATABASE_URL'));
    await addUser('member', a);
    await addUser('coord', a, 'coordinator');
    await addUser('Gone 100%', a, 'member', 'revoked');
    await addUser('outsider', b, 'coordinator');
    member = await signIn('member');
    coord = await signIn('coord');
    outsider = await signIn('outsider');
  });

  afterEach(async () => {
    await t.close();
  });
  afterAll(async () => {
    if (admin) await clear();
    await admin?.end();
    await closeReads?.();
  });

  it('counts only this community, from the records', async () => {
    const before = (await dashboard()).counts;
    expect(before).toMatchObject({ members: 2, coordinators: 1, activeMatches: 0, completedHandovers: 0 });
    const body = { communityId: String(a), categoryId: String(category), title: 'Zebra bags', description: 'Plain' };
    const { id } = (await post(member, '/my/requests', body).expect(201)).body.data;
    expect((await dashboard()).counts.pendingRequests).toBe(before.pendingRequests + 1);
    await post(coord, `/communities/${a}/moderation/requests/${id}/approve`, { revision: 1 }).expect(204);
    const after = await dashboard();
    expect(after.counts).toMatchObject({
      pendingRequests: before.pendingRequests,
      approvedRequests: before.approvedRequests + 1
    });
    expect(after.activity.map((e: { type: string }) => e.type)).toEqual(
      expect.arrayContaining(['request_submitted', 'request_approved'])
    );
    expect(after.community).toMatchObject({ id: String(a) });

    const other = (await get(outsider, `/communities/${b}/dashboard`).expect(200)).body.data;
    expect(other.counts.members).toBe(1);
    expect(JSON.stringify(other)).not.toContain('Zebra');
  });

  it('keeps members, other coordinators and visitors out', async () => {
    for (const page of ['dashboard', 'members', 'invitations']) {
      for (const who of [member, outsider]) await get(who, `/communities/${a}/${page}`).expect(403);
      await request(t.app).get(`/api/v1/communities/${a}/${page}`).expect(401);
    }
  });

  it('lists, searches, filters and pages members without account details', async () => {
    const all = await members();
    expect(all.page.total).toBe(3);
    expect(JSON.stringify(all)).not.toMatch(/example\.test|password|argon|outsider/);
    expect(await names('?role=coordinator')).toEqual(['coord']);
    expect(await names('?status=revoked')).toEqual(['Gone 100%']);
    expect(await names('?q=mem')).toEqual(['member']);
    // % is searched for as itself.
    expect(await names('?q=%25')).toEqual(['Gone 100%']);
    expect((await members('?pageSize=2&page=2')).data).toHaveLength(1);
    await get(coord, `/communities/${a}/members?role=owner`).expect(400);
    await get(coord, `/communities/${a}/members?page=0`).expect(400);
  });

  it('filters invitations by the same status it shows, and never returns a code', async () => {
    const used = await invite('used@example.test');
    const revoked = await invite('revoked@example.test');
    await invite('expired@example.test');
    await invite('waiting@example.test');
    await admin.query("UPDATE invitations SET used_at = UTC_TIMESTAMP() WHERE email = 'used@example.test'");
    await admin.query(
      "UPDATE invitations SET expires_at = UTC_TIMESTAMP() - INTERVAL 1 DAY WHERE email = 'expired@example.test'"
    );
    await post(coord, `/invitations/${revoked.id}/revoke`).expect(204);

    const list = async (query = '') =>
      (await get(coord, `/communities/${a}/invitations${query}`).expect(200)).body;
    for (const status of ['pending', 'used', 'revoked', 'expired']) {
      const { data, page } = await list(`?status=${status}`);
      expect(page.total).toBe(1);
      expect(data[0].status).toBe(status);
    }
    expect((await list('?q=WAIT')).data).toHaveLength(1);
    expect((await list('?pageSize=3&page=2')).data).toHaveLength(1);
    expect(JSON.stringify(await list())).not.toContain(used.code);
    await get(coord, `/communities/${a}/invitations?status=all`).expect(400);
    const types = (await dashboard()).activity.map((e: { type: string }) => e.type);
    expect(types).toEqual(expect.arrayContaining(['invitation_created', 'invitation_used', 'invitation_revoked']));
  });
});
