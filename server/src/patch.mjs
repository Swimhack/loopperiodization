import { HttpError } from './errors.mjs';
import { sameShape } from './shape.mjs';

/**
 * A patch is a list of leaf edits, not a rewritten document.
 *
 * Asking a model to echo a whole document back costs tokens the free tier does
 * not have, and every echoed field is a field it can quietly damage. A patch of
 * `path -> value` pairs keeps the request small, makes the diff the editor shows
 * exact rather than inferred, and narrows what the model is even able to say.
 *
 * The structural guarantee is still sameShape(), applied to the finished
 * document: an edit cannot invent a key, change a type, or resize an array,
 * because those paths either do not resolve or fail the type check first, and
 * the whole-document check then backs that up.
 */

const MAX_EDITS = 40;
const MAX_PATH_LENGTH = 200;
const MAX_STRING_LENGTH = 8000;
const SEGMENT = /^[A-Za-z0-9_-]+$/;

export function parsePath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > MAX_PATH_LENGTH) {
    throw new HttpError(400, 'A patch path must be a short dotted field path');
  }
  const segments = path.split('.');
  return segments.map(segment => {
    if (!SEGMENT.test(segment)) {
      throw new HttpError(400, `Invalid path segment "${segment}" in "${path}"`);
    }
    return /^\d+$/.test(segment) ? Number(segment) : segment;
  });
}

export function getAtPath(root, path) {
  let current = root;
  for (const segment of parsePath(path)) {
    if (current === null || typeof current !== 'object') return undefined;
    if (Array.isArray(current) !== (typeof segment === 'number')) return undefined;
    current = current[segment];
  }
  return current;
}

function assertEditableLeaf(path, before, after) {
  if (before === undefined) {
    throw new HttpError(422, `No field exists at "${path}"`);
  }
  if (before === null || (typeof before === 'object')) {
    // Objects, arrays, and nulls are structure. Only their leaves are copy.
    throw new HttpError(422, `"${path}" is not an editable text field`);
  }
  if (typeof after !== typeof before) {
    throw new HttpError(422, `"${path}" is a ${typeof before} and cannot become a ${typeof after}`);
  }
  if (typeof after === 'string' && after.length > MAX_STRING_LENGTH) {
    throw new HttpError(422, `The value for "${path}" is too long`);
  }
  if (typeof after === 'number' && !Number.isFinite(after)) {
    throw new HttpError(422, `The value for "${path}" is not a finite number`);
  }
}

/**
 * Applies leaf edits to a clone and returns the new document with the diff the
 * editor renders. Unchanged edits are dropped rather than reported, so a model
 * restating existing copy does not produce an empty-looking review card.
 */
export function applyEdits(content, edits) {
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    throw new HttpError(400, 'Patch target must be a JSON object');
  }
  if (!Array.isArray(edits) || edits.length === 0) {
    throw new HttpError(400, 'A patch must contain at least one edit');
  }
  if (edits.length > MAX_EDITS) {
    throw new HttpError(422, `A patch may contain at most ${MAX_EDITS} edits`);
  }

  const next = structuredClone(content);
  const diff = [];
  const seen = new Set();

  for (const edit of edits) {
    if (!edit || typeof edit !== 'object' || Array.isArray(edit)) {
      throw new HttpError(400, 'Each edit must be an object with a path and a value');
    }
    const path = edit.path;
    const segments = parsePath(path);
    if (seen.has(path)) throw new HttpError(422, `"${path}" appears twice in the patch`);
    seen.add(path);

    const before = getAtPath(content, path);
    assertEditableLeaf(path, before, edit.value);
    if (before === edit.value) continue;

    let cursor = next;
    for (const segment of segments.slice(0, -1)) cursor = cursor[segment];
    cursor[segments.at(-1)] = edit.value;
    diff.push({ path, before, after: edit.value });
  }

  if (diff.length === 0) {
    throw new HttpError(422, 'The patch would not change anything');
  }
  if (!sameShape(content, next)) {
    // Unreachable through the per-edit checks above; kept because the shape
    // invariant is what the rendering code downstream actually relies on.
    throw new HttpError(422, 'The patch changed the document structure and was rejected');
  }

  return { content: next, diff };
}

/** Every string/number/boolean leaf, as `path -> value`. */
export function leafEntries(content, prefix = '') {
  const entries = [];
  const walk = (value, path) => {
    if (value === null) return;
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, path ? `${path}.${index}` : String(index)));
      return;
    }
    if (typeof value === 'object') {
      for (const [key, child] of Object.entries(value)) walk(child, path ? `${path}.${key}` : key);
      return;
    }
    entries.push([path, value]);
  };
  walk(content, prefix);
  return entries;
}

export { sameShape };
