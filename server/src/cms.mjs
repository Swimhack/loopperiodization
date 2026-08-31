import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.mjs';
import { withTransaction } from './db.mjs';
import { HttpError } from './http.mjs';

const DOCUMENT_KEY = /^[a-z][a-z0-9_-]*$/;

export function assertDocumentKey(key) {
  if (typeof key !== 'string' || !DOCUMENT_KEY.test(key) || key.length > 64) {
    throw new HttpError(400, 'Invalid document key');
  }
  return key;
}

export function listDocuments(identity) {
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      `select id, key, title, description, published_content, draft_content,
              version, published_at, updated_at
       from public.cms_documents
       order by title`,
    );
    return rows;
  });
}

/** One document, for the AI editor's read_cms_document tool. */
export function readDraftDocument(identity, documentKey) {
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      `select key, title, description, draft_content, version, updated_at
       from public.cms_documents
       where key = $1`,
      [documentKey],
    );
    if (rows.length === 0) throw new HttpError(404, 'Unknown CMS document');
    return rows[0];
  });
}

export function listRevisions(identity, documentKey, limit = 20) {
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      `select r.id, r.document_id, r.version, r.content, r.note, r.created_at
       from public.cms_revisions r
       join public.cms_documents d on d.id = r.document_id
       where d.key = $1
       order by r.version desc
       limit $2`,
      [documentKey, limit],
    );
    return rows;
  });
}

export function saveDraft(identity, documentKey, content) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    throw new HttpError(400, 'Draft content must be a JSON object');
  }
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      `update public.cms_documents
       set draft_content = $2::jsonb
       where key = $1
       returning id, key, version, updated_at`,
      [documentKey, JSON.stringify(content)],
    );
    if (rows.length === 0) throw new HttpError(404, 'Unknown CMS document');
    return rows[0];
  });
}

export function restoreRevision(identity, revisionId) {
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      'select key, version from public.restore_cms_revision($1)',
      [revisionId],
    );
    return rows[0];
  });
}

/**
 * Publishing copies the draft over the published content and writes an
 * immutable revision, inside publish_cms_document(). The generated content file
 * is refreshed afterwards so the public site picks the change up.
 */
export async function publishDocument(identity, documentKey, note) {
  const published = await withTransaction(identity, async client => {
    const { rows } = await client.query(
      'select key, version, published_at from public.publish_cms_document($1, $2)',
      [documentKey, note ?? 'Published from the editor'],
    );
    return rows[0];
  });

  await writeContentFile(identity);
  return published;
}

export function readPublishedDocuments(identity) {
  return withTransaction(identity, async client => {
    const { rows } = await client.query(
      'select key, published_content, version, published_at from public.cms_documents order by key',
    );
    return rows;
  });
}

export function contentFilePath() {
  return path.join(config.siteRoot, 'shared', 'content.json');
}

/**
 * Regenerates the file the public site reads.
 *
 * Written to a temporary name in the same directory and renamed into place, so
 * a reader sees either the previous file or the new one, never a partial write.
 */
export async function writeContentFile(identity) {
  const rows = await readPublishedDocuments(identity);

  // Row-level security returns an empty set rather than an error when the
  // caller is not an administrator. Writing that out would blank every page on
  // the public site, so an empty result is treated as a fault, not as content.
  if (rows.length === 0) {
    throw new Error('Refusing to write an empty content file — no documents were readable');
  }

  const documents = {};
  for (const row of rows) documents[row.key] = row.published_content;

  const payload = JSON.stringify(
    { generatedAt: new Date().toISOString(), documents },
    null,
    2,
  );

  const target = contentFilePath();
  await fs.mkdir(path.dirname(target), { recursive: true });
  const temporary = `${target}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(temporary, payload, { mode: 0o644 });
  await fs.rename(temporary, target);
  return target;
}

export function recordContactSubmission({ name, email, goal, message }) {
  return withTransaction(null, async client => {
    // INSERT ... RETURNING also has to pass the SELECT policy, which is
    // admin-only, so a public submission cannot return the new row.
    const result = await client.query(
      `insert into public.contact_submissions (name, email, goal, message)
       values ($1, $2, $3, $4)`,
      [name, email, goal || null, message],
    );
    if (result.rowCount !== 1) throw new Error('Contact submission was not stored');
    return { stored: true };
  });
}
