#!/usr/bin/env node
/**
 * Creates or updates a CMS administrator.
 *
 * Run as lp_owner, not as the API's lp_app role: minting an administrator is a
 * deployment action, and the web-facing role deliberately has no privilege to
 * do it. There is no public signup path.
 *
 *   PGUSER=lp_owner PGPASSWORD=... PGDATABASE=loopperiodization \
 *     node scripts/create-admin.mjs --email someone@example.com
 *
 * The password is read from stdin without echo, or from LP_ADMIN_PASSWORD.
 */
import process from 'node:process';
import readline from 'node:readline';
import pg from 'pg';
import { hash } from '@node-rs/argon2';

const ARGON_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };
const MIN_PASSWORD_LENGTH = 12;

function argument(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? null : process.argv[index + 1];
}

function promptHidden(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const onData = char => {
      if (['\n', '\r', '\u0004'].includes(char.toString())) return;
      process.stdout.write('\u001b[2K\u001b[200D' + question);
    };
    process.stdin.on('data', onData);
    rl.question(question, answer => {
      process.stdin.off('data', onData);
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const email = (argument('email') ?? '').trim().toLowerCase();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Usage: node scripts/create-admin.mjs --email someone@example.com');
  process.exit(2);
}

const password = process.env.LP_ADMIN_PASSWORD ?? (await promptHidden(`Password for ${email}: `));
if (password.length < MIN_PASSWORD_LENGTH) {
  console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  process.exit(2);
}

const client = new pg.Client({
  host: process.env.PGHOST || '127.0.0.1',
  port: Number.parseInt(process.env.PGPORT || '5432', 10),
  database: process.env.PGDATABASE || 'loopperiodization',
  user: process.env.PGUSER || 'lp_owner',
  password: process.env.PGPASSWORD,
});

await client.connect();
try {
  await client.query('begin');

  const passwordHash = await hash(password, ARGON_OPTIONS);
  const { rows } = await client.query(
    `insert into app.users (email, password_hash)
     values ($1, $2)
     on conflict (email) do update
       set password_hash = excluded.password_hash,
           failed_attempts = 0,
           locked_until = null
     returning id, (xmax = 0) as created`,
    [email, passwordHash],
  );

  await client.query(
    `insert into public.cms_admins (email) values ($1) on conflict do nothing`,
    [email],
  );

  // A password change should not leave old sessions usable.
  if (!rows[0].created) {
    await client.query('select app.session_revoke_all($1)', [rows[0].id]);
  }

  await client.query('commit');
  console.log(`${rows[0].created ? 'Created' : 'Updated'} administrator ${email}`);
  if (!rows[0].created) console.log('Existing sessions for this account were revoked.');
} catch (error) {
  await client.query('rollback').catch(() => {});
  console.error('Failed:', error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
