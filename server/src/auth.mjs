import crypto from 'node:crypto';
import { hash as argonHash, verify as argonVerify } from '@node-rs/argon2';
import { config } from './config.mjs';
import { withTransaction } from './db.mjs';

// OWASP's baseline argon2id parameters: 19 MiB, two iterations, one lane.
const ARGON_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const MIN_PASSWORD_LENGTH = 12;

/**
 * Verified against on failed lookups so that an unknown address costs the same
 * time as a known one, denying an attacker a way to enumerate administrators.
 */
let decoyHash = null;
async function decoy() {
  decoyHash ??= await argonHash(crypto.randomBytes(32).toString('hex'), ARGON_OPTIONS);
  return decoyHash;
}

export function hashPassword(password) {
  return argonHash(password, ARGON_OPTIONS);
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest();
}

const idleInterval = `${config.session.idleMinutes} minutes`;
const absoluteInterval = `${config.session.absoluteHours} hours`;

export async function login({ email, password, userAgent, ip }) {
  const normalised = String(email ?? '').trim().toLowerCase();
  const secret = String(password ?? '');
  if (!normalised || !secret) return null;

  return withTransaction(null, async client => {
    const { rows } = await client.query(
      'select user_id, password_hash, locked from app.login_start($1)',
      [normalised],
    );
    const account = rows[0];

    if (!account) {
      await argonVerify(await decoy(), secret).catch(() => false);
      return null;
    }
    if (account.locked) {
      await argonVerify(await decoy(), secret).catch(() => false);
      return null;
    }

    const ok = await argonVerify(account.password_hash, secret).catch(() => false);
    if (!ok) {
      await client.query('select app.login_failed($1, $2, $3::interval)', [
        normalised,
        config.login.maxAttempts,
        `${config.login.lockoutMinutes} minutes`,
      ]);
      return null;
    }

    await client.query('select app.login_succeeded($1)', [account.user_id]);

    // 256 bits of entropy. Only its SHA-256 reaches the database.
    const token = crypto.randomBytes(32).toString('base64url');
    await client.query(
      'select app.session_create($1, $2, $3::interval, $4::interval, $5, $6::inet)',
      [account.user_id, tokenHash(token), idleInterval, absoluteInterval, userAgent ?? null, ip ?? null],
    );

    return { token, maxAge: config.session.absoluteHours * 3600 };
  });
}

export async function resolveSession(token) {
  if (!token) return null;
  const { rows } = await withTransaction(null, client =>
    client.query('select user_id, email from app.session_resolve($1, $2::interval)', [
      tokenHash(token),
      idleInterval,
    ]),
  );
  const row = rows[0];
  return row ? { userId: row.user_id, email: row.email } : null;
}

export async function logout(token) {
  if (!token) return;
  await withTransaction(null, client =>
    client.query('select app.session_revoke($1)', [tokenHash(token)]),
  );
}

export async function purgeExpiredSessions() {
  const { rows } = await withTransaction(null, client =>
    client.query('select app.session_purge() as removed'),
  );
  return rows[0]?.removed ?? 0;
}

/**
 * Authentication proves who the caller is. CMS access additionally requires an
 * entry in cms_admins, checked here and enforced again by row-level security.
 */
export async function isCmsAdmin(identity) {
  const { rows } = await withTransaction(identity, client =>
    client.query('select public.is_cms_admin() as allowed'),
  );
  return rows[0]?.allowed === true;
}
