import type { Connection, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { repairNotifications } from '../../src/services/notifications.service';
import { hashPassword } from '../../src/services/password';
import { accountUrl, authApp, connect, PASSWORD } from '../helpers/authApp';
import type { Signed } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('in-app notifications', () => {
  let admin: Connection;
  let closeReads: () => Promise<void>;
  let a: number;
  let b: number;
  let category: number;
  let passwordHash: string;
  let t: ReturnType<typeof authApp>;
  let owner: Signed;
  let helper: Signed;
  let bystander: Signed;
  let coord: Signed;
  let outsider: Signed;

  async function addUser(name: string, communityId: number, role = 'member') {
    const email = `${name}@example.test`;
    await admin.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
    const [rows] = await admin.execute<RowDataPacket[]>('SELECT id FROM users WHERE email = ?', [email]);
    await admin.execute('INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [rows[0]!.id, name]);
    await admin.execute('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)', [
      communityId,
      rows[0]!.id,
      role
    ]);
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
  const list = async (who: Signed, query = '') => (await get(who, `/notifications${query}`).expect(200)).body;
  const types = async (who: Signed) => (await list(who)).data.map((n: { type: string }) => n.type).sort();
  const unread = async (who: Signed) => (await get(who, '/notifications/unread-count').expect(200)).body.data.count;

  async function listing(who: Signed, kind: 'requests' | 'offers') {
    const body = {
      communityId: String(a),
      categoryId: String(category),
      title: 'Zebra bags',
      description: 'Plain words',
      ...(kind === 'offers' ? { offerType: 'goods', availability: 'Weekends' } : {})
    };
    return (await post(who, `/my/${kind}`, body).expect(201)).body.data.id as string;
  }
  async function approved(who: Signed, kind: 'requests' | 'offers') {
    const id = await listing(who, kind);
    await post(coord, `/communities/${a}/moderation/${kind}/${id}/approve`, { revision: 1 }).expect(204);
    return id;
  }
  async function pendingMatch() {
    const requestId = await approved(owner, 'requests');
    const offerId = await approved(helper, 'offers');
    return (await post(helper, '/matches', { requestId, offerId }).expect(201)).body.data.id as string;
  }
  const act = (who: Signed, id: string, action: string) => post(who, `/matches/${id}/${action}`).expect(200);

  const clear = async () => {
    for (const table of ['notifications', 'assistance_matches']) await admin.query(`DELETE FROM ${table}`);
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
    for (const table of ['sessions', 'invitations', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    t = authApp(accountUrl('TEST_AUTH_DATABASE_URL'));
    for (const name of ['owner', 'helper', 'bystander']) await addUser(name, a);
    await addUser('coord', a, 'coordinator');
    await addUser('outsider', b, 'coordinator');
    owner = await signIn('owner');
    helper = await signIn('helper');
    bystander = await signIn('bystander');
    coord = await signIn('coord');
    outsider = await signIn('outsider');
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await t.close();
  });
  afterAll(async () => {
    if (admin) await clear();
    await admin?.end();
    await closeReads?.();
  });

  it('tells only the community coordinators about submissions, and again after an edit', async () => {
    const id = await listing(owner, 'requests');
    await listing(helper, 'offers');
    expect(await types(coord)).toEqual(['offer_submitted', 'request_submitted']);
    for (const who of [owner, helper, bystander, outsider]) expect(await types(who)).toEqual([]);

    await request(t.app)
      .put(`/api/v1/my/requests/${id}`)
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', owner.cookie)
      .set('X-CSRF-Token', owner.csrf)
      .send({ categoryId: String(category), title: 'Zebra bags two', description: 'Plain words' })
      .expect(200);
    expect(await unread(coord)).toBe(3);
  });

  it('does not tell a coordinator about their own submission', async () => {
    await listing(coord, 'requests');
    expect(await types(coord)).toEqual([]);
  });

  it('follows a match to completion, telling the other person each time', async () => {
    const id = await pendingMatch();
    expect(await types(owner)).toEqual(['offer_received']);
    expect(await types(helper)).toEqual([]);
    await act(owner, id, 'accept');
    expect(await types(helper)).toEqual(['offer_accepted']);
    await act(owner, id, 'start');
    await act(helper, id, 'confirm');
    await act(owner, id, 'confirm');
    expect(await types(owner)).toEqual(['handover_confirmed', 'offer_received']);
    expect(await types(helper)).toEqual(['handover_started', 'match_completed', 'offer_accepted']);
    expect(await types(bystander)).toEqual([]);
    expect(JSON.stringify(await list(owner))).not.toMatch(/Zebra|example\.test|helper|recipient/);
  });

  it('announces a decline and a cancellation to the other person only', async () => {
    const id = await pendingMatch();
    await act(owner, id, 'decline');
    expect(await types(helper)).toEqual(['offer_declined']);
    await admin.query('DELETE FROM notifications');
    await admin.query('DELETE FROM assistance_matches');

    const second = await pendingMatch();
    await act(owner, second, 'accept');
    await act(helper, second, 'cancel');
    expect(await types(owner)).toEqual(['match_cancelled', 'offer_received']);
    expect(await types(helper)).toEqual(['offer_accepted']);
  });

  it('creates nothing for refused or repeated actions', async () => {
    const id = await pendingMatch();
    await act(owner, id, 'accept');
    await post(owner, `/matches/${id}/accept`).expect(409);
    await repairNotifications(t.handle.db, t.clock.time);
    await repairNotifications(t.handle.db, t.clock.time);
    expect(await types(helper)).toEqual(['offer_accepted']);
    expect(await types(owner)).toEqual(['offer_received']);
  });

  it('keeps the action when a notification fails, reports it and repairs it later', async () => {
    const id = await pendingMatch();
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await admin.query('RENAME TABLE notifications TO notifications_away');
    try {
      await act(owner, id, 'accept');
    } finally {
      await admin.query('RENAME TABLE notifications_away TO notifications');
    }
    expect(logged).toHaveBeenCalled();
    expect(await types(helper)).toEqual([]);
    await repairNotifications(t.handle.db, t.clock.time);
    expect(await types(helper)).toEqual(['offer_accepted']);
  });

  it('pages newest first, filters unread and marks them read', async () => {
    for (let i = 0; i < 3; i += 1) await listing(owner, 'requests');
    const first = await list(coord, '?pageSize=2');
    expect(first.page).toEqual({ page: 1, pageSize: 2, total: 3 });
    const all = (await list(coord)).data;
    expect(all.map((n: { id: string }) => Number(n.id))).toEqual(
      all.map((n: { id: string }) => Number(n.id)).sort((x: number, y: number) => y - x)
    );
    await post(coord, `/notifications/${all[0].id}/read`).expect(204);
    await post(coord, `/notifications/${all[0].id}/read`).expect(204);
    expect(await unread(coord)).toBe(2);
    expect((await list(coord, '?unread=true')).page.total).toBe(2);
    await post(coord, '/notifications/read-all').expect(204);
    expect(await unread(coord)).toBe(0);
    expect((await list(coord)).page.total).toBe(3);
    await get(coord, '/notifications?page=0').expect(400);
    await get(coord, '/notifications?unread=maybe').expect(400);
  });

  it('keeps each person to their own, and needs a session and CSRF token', async () => {
    await listing(owner, 'requests');
    const [item] = (await list(coord)).data;
    for (const who of [owner, outsider]) await post(who, `/notifications/${item.id}/read`).expect(404);
    await post(owner, '/notifications/read-all').expect(204);
    expect(await unread(coord)).toBe(1);
    await request(t.app).get('/api/v1/notifications').expect(401);
    await t.post('/notifications/read-all').set('Cookie', coord.cookie).expect(403);
  });
});
