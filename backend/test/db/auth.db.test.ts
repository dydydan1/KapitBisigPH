import type { Connection, RowDataPacket } from 'mysql2/promise';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword } from '../../src/services/password';
import { cleanUpSessions } from '../../src/services/sessions.service';
import { accountUrl, authApp, connect, ORIGIN, PASSWORD } from '../helpers/authApp';
import type { Signed } from '../helpers/authApp';
import { resetTestDatabase, testTarget } from '../helpers/testDatabase';

const DAY = 86_400_000;
const MINUTE = 60_000;

describe.skipIf(testTarget.status === 'skip')('accounts, sessions and invitations', () => {
  let admin: Connection;
  let closeReads: () => Promise<void>;
  let a: number;
  let b: number;
  let passwordHash: string;
  let t: ReturnType<typeof authApp>;

  const rows = async (sql: string, params: (string | number)[] = []) =>
    (await admin.execute<RowDataPacket[]>(sql, params))[0];

  // Puts an account straight into the database, as the owner script would.
  async function addUser(email: string, communityId: number, role: 'member' | 'coordinator') {
    await admin.execute('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, passwordHash]);
    const [user] = await rows('SELECT id FROM users WHERE email = ?', [email]);
    await admin.execute('INSERT INTO user_profiles (user_id, display_name) VALUES (?, ?)', [user!.id, email]);
    await admin.execute('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)', [
      communityId,
      user!.id,
      role
    ]);
  }

  const cookieOf = (response: request.Response): string =>
    String(response.headers['set-cookie']?.[0] ?? '').split(';')[0] ?? '';

  async function signedIn(cookie: string): Promise<Signed> {
    const session = await request(t.app).get('/api/v1/auth/session').set('Cookie', cookie).expect(200);
    return { cookie, csrf: session.body.data.csrfToken as string };
  }

  async function signIn(email: string): Promise<Signed> {
    const response = await t.post('/auth/sign-in', { email, password: PASSWORD }).expect(200);
    return signedIn(cookieOf(response));
  }

  const as = (who: Signed, path: string, body: object = {}) =>
    t.post(path, body).set('Cookie', who.cookie).set('X-CSRF-Token', who.csrf);

  const getSession = (who: Signed) => request(t.app).get('/api/v1/auth/session').set('Cookie', who.cookie);

  async function invite(who: Signed, email: string) {
    const response = await as(who, `/communities/${a}/invitations`, { email }).expect(201);
    return response.body.data as { id: string; code: string; expiresAt: string };
  }

  const registration = (email: string, code: string) => ({ email, code, displayName: 'New Member', password: PASSWORD });

  // last_seen_at is written just after the response, so give it a moment.
  const lastSeen = async () => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    const [row] = await rows('SELECT last_seen_at FROM sessions ORDER BY id DESC LIMIT 1');
    return (row!.last_seen_at as Date).getTime();
  };

  beforeAll(async () => {
    const reset = await resetTestDatabase();
    closeReads = reset.handle.close;
    ({ a, b } = reset.fixtures.communityIds);
    admin = await connect(process.env.TEST_DATABASE_URL ?? '');
    passwordHash = await hashPassword(PASSWORD);
  });

  beforeEach(async () => {
    for (const table of ['notifications', 'sessions', 'invitations', 'community_members', 'user_profiles', 'users']) {
      await admin.query(`DELETE FROM ${table}`);
    }
    t = authApp(accountUrl('TEST_AUTH_DATABASE_URL'));
    await addUser('coord@example.test', a, 'coordinator');
    await addUser('member@example.test', a, 'member');
    await addUser('other@example.test', b, 'coordinator');
  });

  afterEach(async () => {
    await t.close();
  });
  afterAll(async () => {
    await admin?.end();
    await closeReads?.();
  });

  describe('registration', () => {
    it('creates an Argon2id account and a member role, once', async () => {
      const coordinator = await signIn('coord@example.test');
      const { code } = await invite(coordinator, 'New@Example.test');
      const response = await t.post('/auth/register', registration(' NEW@example.test ', code)).expect(201);

      const cookie = response.headers['set-cookie']![0]!;
      expect(cookie).toMatch(/^__Host-kb_session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/);
      const session = await request(t.app).get('/api/v1/auth/session').set('Cookie', cookieOf(response)).expect(200);
      expect(session.body.data.memberships).toEqual([
        { communityId: String(a), communityName: 'Test Barangay A', role: 'member' }
      ]);
      expect(JSON.stringify(session.body)).not.toContain(cookieOf(response).split('=')[1]);

      const [user] = await rows("SELECT id, password_hash FROM users WHERE email = 'new@example.test'");
      expect(user!.password_hash).toMatch(/^\$argon2id\$v=19\$m=131072,t=2,p=1\$/);
      const [used] = await rows('SELECT used_at, used_by_user_id, code_hash FROM invitations');
      expect(used!.used_at).not.toBeNull();
      expect(used!.used_by_user_id).toBe(user!.id);
      expect(used!.code_hash).not.toBe(code);

      const again = await t.post('/auth/register', registration('new@example.test', code)).expect(400);
      expect(again.body.error.code).toBe('invalid_invitation');
    });

    it('gives the same answer for unknown, mismatched, revoked, expired and taken', async () => {
      const coordinator = await signIn('coord@example.test');
      const good = await invite(coordinator, 'new@example.test');
      const revoked = await invite(coordinator, 'new@example.test');
      await as(coordinator, `/invitations/${revoked.id}/revoke`).expect(204);
      const taken = await invite(coordinator, 'member@example.test');

      const answers = [
        await t.post('/auth/register', registration('new@example.test', 'no-such-code')),
        await t.post('/auth/register', registration('someone@example.test', good.code)),
        await t.post('/auth/register', registration('new@example.test', revoked.code)),
        await t.post('/auth/register', registration('member@example.test', taken.code))
      ];
      t.clock.time += 7 * DAY;
      answers.push(await t.post('/auth/register', registration('new@example.test', good.code)));

      for (const answer of answers) {
        expect(answer.status).toBe(400);
        expect(answer.body).toEqual(answers[0]!.body);
      }
      expect(await rows('SELECT id FROM users')).toHaveLength(3);
    });

    it('lets one of two simultaneous redemptions win', async () => {
      const { code } = await invite(await signIn('coord@example.test'), 'new@example.test');
      const results = await Promise.all([
        t.post('/auth/register', registration('new@example.test', code)),
        t.post('/auth/register', registration('new@example.test', code))
      ]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 400]);
    });

    it('rejects a short password without using the invitation', async () => {
      const { code } = await invite(await signIn('coord@example.test'), 'new@example.test');
      await t.post('/auth/register', { ...registration('new@example.test', code), password: 'short' }).expect(400);
      await t.post('/auth/register', registration('new@example.test', code)).expect(201);
    });

    it('allows ten attempts an hour from one address', async () => {
      for (let i = 0; i < 10; i += 1) {
        await t.post('/auth/register', registration('new@example.test', 'guess')).expect(400);
      }
      const limited = await t.post('/auth/register', registration('new@example.test', 'guess')).expect(429);
      expect(limited.headers['retry-after']).toBeDefined();
      t.clock.time += 60 * MINUTE;
      await t.post('/auth/register', registration('new@example.test', 'guess')).expect(400);
    });
  });

  describe('sign-in and sign-out', () => {
    it('fails the same way for a wrong password, an unknown email and a disabled account', async () => {
      await admin.query("UPDATE users SET account_status = 'disabled' WHERE email = 'other@example.test'");
      const wrong = await t.post('/auth/sign-in', { email: 'member@example.test', password: 'not the password' });
      const unknown = await t.post('/auth/sign-in', { email: 'nobody@example.test', password: PASSWORD });
      const disabled = await t.post('/auth/sign-in', { email: 'other@example.test', password: PASSWORD });
      for (const answer of [wrong, unknown, disabled]) {
        expect(answer.status).toBe(401);
        expect(answer.body).toEqual(wrong.body);
        expect(answer.headers['set-cookie']).toBeUndefined();
      }
    });

    it('limits five failures per address and email, without counting successes', async () => {
      const attempt = (email: string, password: string) => t.post('/auth/sign-in', { email, password });
      for (let i = 0; i < 4; i += 1) await attempt('member@example.test', 'wrong').expect(401);
      await attempt('member@example.test', PASSWORD).expect(200);
      await attempt('member@example.test', 'wrong').expect(401);
      await attempt('member@example.test', PASSWORD).expect(429);
      await attempt('coord@example.test', PASSWORD).expect(200);
      t.clock.time += 15 * MINUTE;
      await attempt('member@example.test', PASSWORD).expect(200);
    });

    it('revokes the session on sign-out', async () => {
      const member = await signIn('member@example.test');
      const response = await as(member, '/auth/sign-out').expect(204);
      expect(response.headers['set-cookie']![0]).toContain('Max-Age=0');
      await getSession(member).expect(401);
      const [row] = await rows('SELECT session_hash, revoked_at FROM sessions');
      expect(row!.revoked_at).not.toBeNull();
      expect(member.cookie).not.toContain(row!.session_hash);
    });
  });

  describe('session expiry', () => {
    it('ends after seven idle days, and activity restarts the count', async () => {
      const member = await signIn('member@example.test');
      t.clock.time += 6 * DAY;
      await getSession(member).expect(200);
      await lastSeen();
      t.clock.time += 6 * DAY;
      await getSession(member).expect(200);
      await lastSeen();
      t.clock.time += 7 * DAY;
      await getSession(member).expect(401);
    });

    it('ends thirty days after creation however active it is', async () => {
      const member = await signIn('member@example.test');
      for (let day = 5; day < 30; day += 5) {
        t.clock.time += 5 * DAY;
        await getSession(member).expect(200);
        await lastSeen();
      }
      t.clock.time += 5 * DAY;
      await getSession(member).expect(401);
    });

    it('writes last_seen_at at most every five minutes, for 2xx and 4xx but not failed CSRF', async () => {
      const member = await signIn('member@example.test');
      const start = await lastSeen();
      t.clock.time += 4 * MINUTE;
      await getSession(member).expect(200);
      expect(await lastSeen()).toBe(start);

      t.clock.time += 2 * MINUTE;
      await as({ ...member, csrf: 'wrong' }, '/auth/sign-out').expect(403);
      expect(await lastSeen()).toBe(start);

      await request(t.app).get(`/api/v1/communities/${a}/invitations`).set('Cookie', member.cookie).expect(403);
      expect(await lastSeen()).toBeGreaterThan(start);
    });

    it('cleans up only dead sessions', async () => {
      await signIn('member@example.test');
      expect(await cleanUpSessions(t.handle.db, t.clock.time)).toBe(0);
      expect(await cleanUpSessions(t.handle.db, t.clock.time + 8 * DAY)).toBe(1);
    });
  });

  describe('CSRF and Origin', () => {
    it('refuses a missing, wrong or borrowed token', async () => {
      const member = await signIn('member@example.test');
      const other = await signIn('coord@example.test');
      await t.post('/auth/sign-out').set('Cookie', member.cookie).expect(403);
      await as({ ...member, csrf: other.csrf }, '/auth/sign-out').expect(403);
      await getSession(member).expect(200);
    });

    it('refuses a missing or foreign Origin on every state-changing route', async () => {
      const member = await signIn('member@example.test');
      const paths = ['/auth/register', '/auth/sign-in', '/auth/sign-out', `/communities/${a}/invitations`, '/invitations/1/revoke'];
      for (const path of paths) {
        for (const origin of [undefined, 'http://evil.test', `${ORIGIN}.evil.test`]) {
          const attempt = request(t.app).post(`/api/v1${path}`).set('Cookie', member.cookie).set('X-CSRF-Token', member.csrf);
          if (origin) attempt.set('Origin', origin);
          const response = await attempt.send({});
          expect([path, response.body.error.code]).toEqual([path, 'bad_origin']);
        }
      }
    });

    it('answers 400, not 500, to a broken body', async () => {
      await t.post('/auth/sign-in').set('Content-Type', 'application/json').send('{').expect(400);
    });
  });

  describe('coordinator invitations', () => {
    it('are refused to signed-out visitors, members and other communities', async () => {
      await request(t.app).get(`/api/v1/communities/${a}/invitations`).expect(401);
      const member = await signIn('member@example.test');
      const outsider = await signIn('other@example.test');
      const { id } = await invite(await signIn('coord@example.test'), 'new@example.test');
      for (const who of [member, outsider]) {
        await as(who, `/communities/${a}/invitations`, { email: 'x@example.test' }).expect(403);
        await request(t.app).get(`/api/v1/communities/${a}/invitations`).set('Cookie', who.cookie).expect(403);
        await as(who, `/invitations/${id}/revoke`).expect(404);
      }
    });

    it('only ever create members, last seven days and never list codes', async () => {
      const coordinator = await signIn('coord@example.test');
      const response = await as(coordinator, `/communities/${a}/invitations`, {
        email: 'new@example.test',
        role: 'coordinator'
      }).expect(201);
      expect(Date.parse(response.body.data.expiresAt) - t.clock.time).toBe(7 * DAY);
      await t.post('/auth/register', registration('new@example.test', response.body.data.code)).expect(201);
      const [member] = await rows(
        "SELECT m.role FROM community_members m JOIN users u ON u.id = m.user_id WHERE u.email = 'new@example.test'"
      );
      expect(member!.role).toBe('member');

      const list = await request(t.app).get(`/api/v1/communities/${a}/invitations`).set('Cookie', coordinator.cookie);
      expect(list.body.data).toEqual([expect.objectContaining({ email: 'new@example.test', status: 'used' })]);
      expect(JSON.stringify(list.body)).not.toContain(response.body.data.code);
      await as(coordinator, `/invitations/${response.body.data.id}/revoke`).expect(409);
    });

    it('stop at twenty a day per coordinator', async () => {
      const coordinator = await signIn('coord@example.test');
      for (let i = 0; i < 20; i += 1) await invite(coordinator, `n${i}@example.test`);
      await as(coordinator, `/communities/${a}/invitations`, { email: 'x@example.test' }).expect(429);
      await as(await signIn('other@example.test'), `/communities/${b}/invitations`, { email: 'x@example.test' }).expect(201);
    });

    it('stop as soon as the coordinator is removed', async () => {
      const coordinator = await signIn('coord@example.test');
      await admin.query(
        "UPDATE community_members m JOIN users u ON u.id = m.user_id SET m.membership_status = 'revoked' WHERE u.email = 'coord@example.test'"
      );
      await as(coordinator, `/communities/${a}/invitations`, { email: 'x@example.test' }).expect(403);
    });
  });

  it('leaves public browsing open, and account requests out of the listing limit', async () => {
    for (let i = 0; i < 65; i += 1) await request(t.app).get('/api/v1/auth/session').expect(401);
    await request(t.app).get('/api/v1/requests').expect(200);
    await request(t.app).get('/api/v1/offers').expect(200);
  });

  describe.skipIf(!process.env.TEST_AUTH_DATABASE_URL)('the API account grants', () => {
    it('refuse everything the API must not do', async () => {
      const api = await connect(accountUrl('TEST_AUTH_DATABASE_URL'));
      try {
        for (const sql of [
          "UPDATE users SET password_hash = 'x'",
          "UPDATE users SET account_status = 'disabled'",
          'DELETE FROM users',
          "UPDATE community_members SET role = 'coordinator'",
          'DELETE FROM community_members',
          'DELETE FROM invitations',
          "UPDATE invitations SET email = 'x'",
          "INSERT INTO invitations (community_id, email, code_hash, expires_at, created_by_membership_id, used_at) VALUES (1,'x','x',UTC_TIMESTAMP(),1,UTC_TIMESTAMP())",
          'UPDATE sessions SET expires_at = UTC_TIMESTAMP()',
          "UPDATE communities SET name = 'x'",
          'SELECT * FROM schema_migrations',
          'DELETE FROM assistance_requests',
          'CREATE TABLE x (id INT)'
        ]) {
          await expect(api.query(sql), sql).rejects.toThrow(/denied/i);
        }
      } finally {
        await api.end();
      }
    });
  });
});
