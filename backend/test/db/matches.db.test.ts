import type { Connection, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../src/services/password';
import { accountUrl, authApp, connect, PASSWORD } from '../helpers/authApp';
import type { Signed } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

describe.skipIf(testTarget.status === 'skip')('offers of help and handovers', () => {
  let admin: Connection;
  let closeReads: () => Promise<void>;
  let a: number;
  let b: number;
  let category: number;
  let passwordHash: string;
  let t: ReturnType<typeof authApp>;
  let owner: Signed;
  let helper: Signed;
  let second: Signed;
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

  const requestBody = () => ({
    communityId: String(a),
    categoryId: String(category),
    title: 'Zebra school bags',
    description: 'Two bags needed'
  });
  const offerBody = (communityId = a) => ({
    communityId: String(communityId),
    categoryId: String(category),
    offerType: 'goods',
    title: 'Zebra spare bags',
    description: 'Bags to share',
    availability: 'Weekends'
  });

  async function listing(who: Signed, kind: 'requests' | 'offers', approver: Signed | null = coord, body?: object) {
    const sent = body ?? (kind === 'requests' ? requestBody() : offerBody());
    const { data } = (await post(who, `/my/${kind}`, sent).expect(201)).body;
    if (approver) {
      await post(approver, `/communities/${data.communityId}/moderation/${kind}/${data.id}/approve`, {
        revision: 1
      }).expect(204);
    }
    return data.id as string;
  }
  const submit = (who: Signed, requestId: string, offerId: string) =>
    post(who, '/matches', { requestId, offerId });
  const act = (who: Signed, id: string, action: string) => post(who, `/matches/${id}/${action}`);
  const publicStatus = async (id: string) =>
    (await request(t.app).get(`/api/v1/requests/${id}`).expect(200)).body.data.status as string;

  // An approved request, the helper's approved offer and the submitted match.
  async function pending() {
    const requestId = await listing(owner, 'requests');
    const offerId = await listing(helper, 'offers');
    const id = (await submit(helper, requestId, offerId).expect(201)).body.data.id as string;
    return { requestId, offerId, id };
  }

  const clear = async () => {
    await admin.query('DELETE FROM profile_photos');
    await admin.query('DELETE FROM assistance_matches');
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
    for (const table of ['notifications', 'sessions', 'invitations', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    t = authApp(accountUrl('TEST_AUTH_DATABASE_URL'));
    for (const name of ['owner', 'helper', 'second', 'bystander']) await addUser(name, a);
    await addUser('coord', a, 'coordinator');
    await addUser('outsider', b, 'coordinator');
    owner = await signIn('owner');
    helper = await signIn('helper');
    second = await signIn('second');
    bystander = await signIn('bystander');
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

  it('goes from offer to completion only after both confirm', async () => {
    const { requestId, id } = await pending();
    const incoming = (await get(owner, '/matches').expect(200)).body.data;
    expect(incoming).toMatchObject([{ id, side: 'requester', status: 'pending', helperName: 'helper' }]);
    expect(JSON.stringify(incoming)).not.toContain('@example.test');
    expect(await publicStatus(requestId)).toBe('published');

    await act(owner, id, 'confirm').expect(409);
    await act(owner, id, 'accept').expect(200);
    expect(await publicStatus(requestId)).toBe('matched');
    await act(helper, id, 'confirm').expect(409);
    await act(helper, id, 'start').expect(200);
    expect(await publicStatus(requestId)).toBe('in-progress');

    const half = (await act(helper, id, 'confirm').expect(200)).body.data;
    expect(half).toMatchObject({ status: 'awaiting_confirmation', requesterConfirmedAt: null, completedAt: null });
    expect(half.helperConfirmedAt).not.toBeNull();
    await act(helper, id, 'confirm').expect(409);

    const done = (await act(owner, id, 'confirm').expect(200)).body.data;
    expect(done.status).toBe('completed');
    expect(done.completedAt).not.toBeNull();
    expect(await publicStatus(requestId)).toBe('completed');
    for (const action of ['cancel', 'confirm', 'start']) await act(owner, id, action).expect(409);
  });

  it('takes offers only on approved requests, from approved offers, not your own', async () => {
    const offerId = await listing(helper, 'offers');
    const unreviewed = await listing(owner, 'requests', null);
    await submit(helper, unreviewed, offerId).expect(404);
    await post(coord, `/communities/${a}/moderation/requests/${unreviewed}/reject`, { revision: 1 }).expect(204);
    await submit(helper, unreviewed, offerId).expect(404);

    const requestId = await listing(owner, 'requests');
    await submit(helper, requestId, await listing(helper, 'offers', null)).expect(409);
    await submit(second, requestId, offerId).expect(404);
    await submit(owner, requestId, await listing(owner, 'offers')).expect(403);
    const eligible = (await get(helper, `/matches/eligible/${requestId}`).expect(200)).body.data;
    expect(eligible.map((o: { id: string }) => o.id)).toEqual([offerId]);
  });

  it('keeps other communities out', async () => {
    const requestId = await listing(owner, 'requests');
    await addUser('elsewhere', b);
    const elsewhere = await signIn('elsewhere');
    const offerId = await listing(elsewhere, 'offers', outsider, offerBody(b));
    await submit(elsewhere, requestId, offerId).expect(404);
    await get(elsewhere, `/matches/eligible/${requestId}`).expect(404);
  });

  it('refuses a second open submission and ignores ids it did not ask for', async () => {
    const { requestId, offerId, id } = await pending();
    await submit(helper, requestId, offerId).expect(409);
    await submit(helper, requestId, await listing(helper, 'offers')).expect(409);
    await act(helper, id, 'withdraw').expect(200);
    const again = await post(helper, '/matches', {
      requestId,
      offerId,
      helperMembershipId: '1',
      status: 'matched'
    }).expect(201);
    expect(again.body.data).toMatchObject({ status: 'pending', helperName: 'helper' });
  });

  it('hides a match from everyone else and lets each side do only its own steps', async () => {
    const { id } = await pending();
    for (const who of [bystander, coord, outsider]) {
      await get(who, `/matches/${id}`).expect(404);
      await act(who, id, 'accept').expect(404);
      await act(who, id, 'confirm').expect(404);
      expect((await get(who, '/matches').expect(200)).body.data).toEqual([]);
    }
    await act(helper, id, 'accept').expect(403);
    await act(helper, id, 'decline').expect(403);
    await act(owner, id, 'withdraw').expect(403);
    await t.post(`/matches/${id}/accept`).set('Cookie', owner.cookie).expect(403);
    await request(t.app).get('/api/v1/matches').expect(401);
  });

  it('keeps a declined offer on record', async () => {
    const { requestId, id } = await pending();
    const declined = (await act(owner, id, 'decline').expect(200)).body.data;
    expect(declined.status).toBe('declined');
    expect(declined.decidedAt).not.toBeNull();
    await act(owner, id, 'accept').expect(409);
    expect(await publicStatus(requestId)).toBe('published');
  });

  it('accepts only one of two offers made at the same moment', async () => {
    const { requestId, id } = await pending();
    const offerId = await listing(second, 'offers');
    const other = (await submit(second, requestId, offerId).expect(201)).body.data.id as string;
    const results = await Promise.all([act(owner, id, 'accept'), act(owner, other, 'accept')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const [rows] = await admin.query<RowDataPacket[]>("SELECT id FROM assistance_matches WHERE status = 'matched'");
    expect(rows).toHaveLength(1);
    await submit(bystander, requestId, await listing(bystander, 'offers')).expect(409);
  });

  it('lets one offer serve only one active arrangement', async () => {
    const { offerId, id } = await pending();
    const requestId = await listing(second, 'requests');
    const other = (await submit(helper, requestId, offerId).expect(201)).body.data.id as string;
    await act(owner, id, 'accept').expect(200);
    const refused = await act(second, other, 'accept').expect(409);
    expect(refused.body.error.code).toBe('offer_busy');
  });

  it('blocks edits and withdrawal while active, and cancellation frees both', async () => {
    const { requestId, offerId, id } = await pending();
    await act(owner, id, 'cancel').expect(409);
    await act(owner, id, 'accept').expect(200);
    await post(owner, `/my/requests/${requestId}/withdraw`).expect(409);
    await post(helper, `/my/offers/${offerId}/withdraw`).expect(409);
    await request(t.app)
      .put(`/api/v1/my/requests/${requestId}`)
      .set('Origin', 'http://localhost:5173')
      .set('Cookie', owner.cookie)
      .set('X-CSRF-Token', owner.csrf)
      .send(requestBody())
      .expect(409);

    await act(helper, id, 'start').expect(200);
    await act(owner, id, 'confirm').expect(200);
    const cancelled = (await act(helper, id, 'cancel').expect(200)).body.data;
    expect(cancelled).toMatchObject({ status: 'cancelled', cancelledBy: 'helper' });
    expect(cancelled.cancelledAt).not.toBeNull();
    expect(await publicStatus(requestId)).toBe('published');
    await post(owner, `/my/requests/${requestId}/withdraw`).expect(204);
  });

  it('takes no new offers once the requester has left the community', async () => {
    const requestId = await listing(owner, 'requests');
    const offerId = await listing(helper, 'offers');
    await admin.query(
      "UPDATE community_members SET membership_status = 'revoked' WHERE user_id = (SELECT id FROM users WHERE email = 'owner@example.test')"
    );
    await get(helper, `/matches/eligible/${requestId}`).expect(409);
    await submit(helper, requestId, offerId).expect(409);
  });

  it('shows a profile photo to the same community only', async () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
    const upload = (who: Signed, image: Buffer) => post(who, '/profile/photo', { image: image.toString('base64') });
    const { id } = await pending();
    const match = (await get(owner, `/matches/${id}`).expect(200)).body.data;

    await get(owner, '/profile/photo').expect(404);
    await upload(owner, Buffer.from('<svg onload=alert(1)>')).expect(400);
    await upload(owner, Buffer.concat([jpeg, Buffer.from('Exif\0\0gps')])).expect(400);
    await upload(owner, Buffer.concat([jpeg, Buffer.alloc(61 * 1024)])).expect(400);
    await upload(owner, Buffer.from(jpeg).fill(9, 4, 5)).expect(204);
    await upload(owner, jpeg).expect(204);

    const seen = await get(helper, `/members/${match.requesterId}/photo`).expect(200);
    expect(seen.headers['content-type']).toBe('image/jpeg');
    expect(seen.headers['x-content-type-options']).toBe('nosniff');
    expect(seen.body).toEqual(jpeg);
    await get(outsider, `/members/${match.requesterId}/photo`).expect(404);
    await request(t.app).get(`/api/v1/members/${match.requesterId}/photo`).expect(401);
    // No CSRF token, no change.
    await t.post('/profile/photo/remove').set('Cookie', owner.cookie).expect(403);

    await post(owner, '/profile/photo/remove').expect(204);
    await get(helper, `/members/${match.requesterId}/photo`).expect(404);
  });

  it('cannot accept once the offer was taken back', async () => {
    const { offerId, id } = await pending();
    await post(helper, `/my/offers/${offerId}/withdraw`).expect(204);
    expect((await get(owner, `/matches/${id}`).expect(200)).body.data.available).toBe(false);
    await act(owner, id, 'accept').expect(409);
  });
});
