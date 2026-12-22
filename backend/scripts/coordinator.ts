// Owner-run: npm run coordinator -- <create|promote|demote|remove>
// Uses OWNER_DATABASE_URL. Passwords are typed at a hidden prompt, never passed as
// arguments or environment variables.
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { createConnection } from 'mysql2/promise';
import { loadEnvFile } from '../src/config/loadEnvFile';
import { describeTarget, toConnectionOptions } from '../src/db/databaseUrl';
import { hashPassword } from '../src/services/password';
import { parseDisplayName, parseEmail, parsePassword } from '../src/utils/validation';
import { changeCoordinator } from './lib/coordinators';
import type { CoordinatorAction, CoordinatorChange } from './lib/coordinators';
import { checkOwnerTarget } from './lib/guards';

const ACTIONS: readonly CoordinatorAction[] = ['create', 'promote', 'demote', 'remove'];

function ask(question: string, hidden = false): Promise<string> {
  let muted = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!muted) process.stdout.write(chunk, encoding);
      done();
    }
  });
  const reader = createInterface({ input: process.stdin, output, terminal: true });
  return new Promise((resolve) => {
    reader.question(question, (answer) => {
      reader.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    });
    muted = hidden;
  });
}

async function main(): Promise<void> {
  const action = process.argv[2] as CoordinatorAction;
  if (!ACTIONS.includes(action) || process.argv.length > 3) {
    throw new Error(`Usage: npm run coordinator -- <${ACTIONS.join('|')}>`);
  }
  if (!process.stdin.isTTY) {
    throw new Error('Run this in an interactive terminal.');
  }
  loadEnvFile('.env', ['NODE_ENV', 'OWNER_DATABASE_URL']);
  const guard = checkOwnerTarget({ nodeEnv: process.env.NODE_ENV, ownerUrl: process.env.OWNER_DATABASE_URL });
  if (guard.status !== 'ok') {
    throw new Error(guard.reason);
  }
  console.log(`Target: ${describeTarget(guard.target)}`);

  const connection = await createConnection(toConnectionOptions(guard.target));
  try {
    const [communities] = await connection.query('SELECT id, name, city FROM communities ORDER BY id');
    const list = communities as { id: number; name: string; city: string }[];
    for (const c of list) console.log(`  ${c.id}. ${c.name}, ${c.city}`);
    const id = (await ask('Community number: ')).trim();
    const community = list.find((c) => String(c.id) === id);
    if (!community) throw new Error('No community has that number.');

    const change: CoordinatorChange = { action, communityId: community.id, email: parseEmail(await ask('Email: ')) };
    if (action === 'create') {
      const [existing] = await connection.execute('SELECT id FROM users WHERE email = ?', [change.email]);
      if ((existing as unknown[]).length === 0) {
        const displayName = parseDisplayName(await ask('Display name: '));
        const password = parsePassword(await ask('Password (hidden): ', true));
        if ((await ask('Password again (hidden): ', true)) !== password) {
          throw new Error('The passwords did not match. Nothing was changed.');
        }
        change.account = { displayName, passwordHash: await hashPassword(password) };
      }
    }
    if ((await ask(`Type the community name to confirm "${action}": `)) !== community.name) {
      throw new Error('The name did not match. Nothing was changed.');
    }
    await changeCoordinator(connection, change);
    console.log(`Done: ${action} ${change.email} in ${community.name}.`);
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'The change failed.');
  process.exit(1);
});
