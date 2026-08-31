import { sameShape } from './shape.mjs';

/**
 * Applying a model-proposed change set to a CMS document.
 *
 * The model is only ever allowed to rewrite leaf values that already exist. It
 * addresses them by dotted path, which keeps the wire format small enough that
 * a model does not have to echo a whole document back and cannot lose part of
 * it on the way. Every guarantee that shape.mjs makes about a whole-document
 * rewrite is re-checked here on the result.
 */

export class PatchError extends Error {}

const SEGMENT = /^[A-Za-z0-9_-]+$/;
const MAX_DEPTH = 10;
const MAX_STRING_LENGTH = 20_000;

function parsePath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 300) {
    throw new PatchError('A change needs a "path" naming the field to rewrite');
  }
  const segments = path.split('.');
  if (segments.length > MAX_DEPTH) throw new PatchError(`Path "${path}" is nested too deeply`);
  for (const segment of segments) {
    // __proto__ and friends are already excluded by SEGMENT, but the walk below
    // also refuses to leave plain objects and arrays, so neither can be reached.
    if (!SEGMENT.test(segment)) throw new PatchError(`Path "${path}" contains an unusable segment`);
  }
  return segments;
}

function step(container, segment, path) {
  if (Array.isArray(container)) {
    if (!/^\d+$/.test(segment)) throw new PatchError(`Path "${path}" indexes a list with "${segment}"`);
    const index = Number(segment);
    if (index >= container.length) throw new PatchError(`Path "${path}" is past the end of a list`);
    return index;
  }
  if (container && typeof container === 'object') {
    if (!Object.prototype.hasOwnProperty.call(container, segment)) {
      throw new PatchError(`Path "${path}" does not exist in this document`);
    }
    return segment;
  }
  throw new PatchError(`Path "${path}" goes through a value that has no fields`);
}

export function getAtPath(root, path) {
  const segments = parsePath(path);
  let current = root;
  for (const segment of segments) current = current[step(current, segment, path)];
  return current;
}

function assertReplacement(previous, next, path) {
  if (previous === null || typeof previous === 'object') {
    throw new PatchError(`Path "${path}" is a section, not a text field. Rewrite the fields inside it.`);
  }
  if (next === null || typeof next === 'object') {
    throw new PatchError(`The new value for "${path}" must be a single text, number, or true/false value`);
  }
  if (typeof previous !== typeof next) {
    throw new PatchError(
      `Path "${path}" holds a ${typeof previous} and cannot be replaced with a ${typeof next}`,
    );
  }
  if (typeof next === 'string' && next.length > MAX_STRING_LENGTH) {
    throw new PatchError(`The new value for "${path}" is too long`);
  }
  if (typeof next === 'number' && !Number.isFinite(next)) {
    throw new PatchError(`The new value for "${path}" is not a usable number`);
  }
}

/**
 * Returns a new document with the changes applied, plus the before/after pairs
 * for the ones that actually altered something. Throws rather than applying a
 * partial change set: the administrator reviews one coherent proposal or none.
 */
export function applyChanges(content, changes) {
  if (!Array.isArray(changes) || changes.length === 0) {
    throw new PatchError('Provide at least one change');
  }
  if (changes.length > 100) throw new PatchError('Too many changes in one proposal');

  const next = structuredClone(content);
  const applied = [];

  for (const change of changes) {
    if (!change || typeof change !== 'object' || Array.isArray(change)) {
      throw new PatchError('Each change must be an object with "path" and "value"');
    }
    const { path } = change;
    const segments = parsePath(path);

    let container = next;
    for (const segment of segments.slice(0, -1)) {
      container = container[step(container, segment, path)];
    }
    const key = step(container, segments.at(-1), path);

    const before = container[key];
    assertReplacement(before, change.value, path);
    if (before === change.value) continue;

    container[key] = change.value;
    applied.push({ path, before, after: change.value });
  }

  if (applied.length === 0) throw new PatchError('Those changes match the current content already');

  // Nothing above can add a key or resize a list, so this should never fire.
  // It stays because it is the check the rest of the system relies on, and a
  // future change to the walk must not be able to quietly weaken it.
  if (!sameShape(content, next)) {
    throw new PatchError('The proposed changes would alter the document structure');
  }

  return { content: next, applied };
}
