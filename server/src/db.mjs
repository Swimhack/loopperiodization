import pg from 'pg';
import { config } from './config.mjs';

export const pool = new pg.Pool(config.database);

pool.on('error', error => {
  console.error('[db] idle client error', error.message);
});

/**
 * Runs `handler` inside a transaction, optionally under a request identity.
 *
 * The identity is applied with set_config(..., true), which scopes it to this
 * transaction. Session scope would be wrong here: the connection returns to the
 * pool afterwards, and the next request to borrow it would inherit whoever used
 * it last. Row-level security reads these settings, so that would silently
 * hand one administrator's access to an unauthenticated request.
 */
export async function withTransaction(identity, handler) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    if (identity) {
      await client.query(
        `select set_config('app.user_id', $1, true),
                set_config('app.user_email', $2, true)`,
        [identity.userId, identity.email],
      );
    }
    const result = await handler(client);
    await client.query('commit');
    return result;
  } catch (error) {
    await client.query('rollback').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function closePool() {
  await pool.end();
}
