#!/usr/bin/env node
/**
 * Regenerates the public content file from published CMS content.
 *
 * Publishing does this automatically. Use this after a restore, a manual
 * database change, or to create the file for the first time.
 *
 *   PGPASSWORD=... node scripts/generate-content.mjs --as someone@example.com
 *
 * The identity must be a CMS administrator: reads are governed by row-level
 * security, and an anonymous read would return nothing.
 */
import process from 'node:process';
import { writeContentFile } from '../src/cms.mjs';
import { closePool } from '../src/db.mjs';

function argument(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? null : process.argv[index + 1];
}

const email = (argument('as') ?? process.env.LP_CONTENT_ADMIN ?? '').trim().toLowerCase();
if (!email) {
  console.error('Usage: node scripts/generate-content.mjs --as admin@example.com');
  process.exit(2);
}

try {
  const target = await writeContentFile({ userId: null, email });
  console.log(`Wrote ${target}`);
} catch (error) {
  console.error('Failed:', error.message);
  process.exitCode = 1;
} finally {
  await closePool().catch(() => {});
}
