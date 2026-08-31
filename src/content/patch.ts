import type { CmsDocumentContent, CmsValue } from './default-content';

/**
 * The browser's half of the patch contract.
 *
 * The server is the authority: it validates every patch it proposes and would
 * reject a save that changed the document's structure. This exists because the
 * editor applies patches to a local draft that may already contain unsaved
 * edits, so it needs to apply and diff them itself rather than accept a
 * document computed elsewhere. Keeping the same rules here means a patch that
 * the server accepted cannot become a structural change on the way in.
 */

export interface FieldEdit {
  path: string;
  before: CmsValue;
  after: CmsValue;
}

export interface ProposedPatch {
  documentKey: string;
  documentTitle: string;
  summary: string;
  edits: FieldEdit[];
}

const SEGMENT = /^[A-Za-z0-9_-]+$/;

/** Mirrors server/src/shape.mjs. */
export function sameShape(original: unknown, candidate: unknown): boolean {
  if (original === null || candidate === null) return original === candidate;

  const originalIsArray = Array.isArray(original);
  if (originalIsArray !== Array.isArray(candidate)) return false;

  if (originalIsArray) {
    const left = original as unknown[];
    const right = candidate as unknown[];
    if (left.length !== right.length) return false;
    return left.every((item, index) => sameShape(item, right[index]));
  }

  if (typeof original === 'object') {
    if (typeof candidate !== 'object') return false;
    const originalKeys = Object.keys(original as object).sort();
    const candidateKeys = Object.keys(candidate as object).sort();
    if (originalKeys.length !== candidateKeys.length) return false;
    if (originalKeys.some((key, index) => key !== candidateKeys[index])) return false;
    return originalKeys.every(key =>
      sameShape(
        (original as Record<string, unknown>)[key],
        (candidate as Record<string, unknown>)[key],
      ),
    );
  }

  return typeof original === typeof candidate;
}

export function parsePath(path: string): Array<string | number> | null {
  if (!path) return null;
  const segments = path.split('.');
  if (segments.some(segment => !SEGMENT.test(segment))) return null;
  return segments.map(segment => (/^\d+$/.test(segment) ? Number(segment) : segment));
}

export function readPath(root: unknown, path: string): CmsValue | undefined {
  const segments = parsePath(path);
  if (!segments) return undefined;
  let current: unknown = root;
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined;
    if (Array.isArray(current) !== (typeof segment === 'number')) return undefined;
    current = (current as Record<string | number, unknown>)[segment];
  }
  return current as CmsValue | undefined;
}

export function writePath(
  root: CmsDocumentContent,
  path: string,
  value: CmsValue,
): CmsDocumentContent {
  const segments = parsePath(path);
  if (!segments) return root;
  const next = structuredClone(root);
  let cursor = next as unknown as Record<string | number, unknown>;
  for (const segment of segments.slice(0, -1)) {
    const child = cursor[segment];
    if (child === null || typeof child !== 'object') return root;
    cursor = child as Record<string | number, unknown>;
  }
  cursor[segments.at(-1) as string | number] = value;
  return next;
}

/**
 * An edit is applied only where it lands on an existing leaf of the same type.
 * A patch that no longer fits the draft — because the field was edited by hand
 * in the meantime, or the draft was reloaded — is reported as skipped rather
 * than forced.
 */
export function applyEdits(
  content: CmsDocumentContent,
  edits: FieldEdit[],
): { content: CmsDocumentContent; applied: FieldEdit[]; skipped: FieldEdit[] } {
  let next = content;
  const applied: FieldEdit[] = [];
  const skipped: FieldEdit[] = [];

  for (const edit of edits) {
    const current = readPath(next, edit.path);
    const editable =
      current !== undefined &&
      current !== null &&
      typeof current !== 'object' &&
      typeof current === typeof edit.after;

    if (!editable || current === edit.after) {
      skipped.push(edit);
      continue;
    }
    const updated = writePath(next, edit.path, edit.after);
    if (updated === next) {
      skipped.push(edit);
      continue;
    }
    next = updated;
    applied.push(edit);
  }

  return { content: next, applied, skipped };
}

/**
 * Leaf-level differences between two documents of the same shape, used to tell
 * the preview what changed without resending the document, and to show how far
 * a draft has drifted from what is saved.
 */
export function diffLeaves(base: unknown, next: unknown, prefix = ''): FieldEdit[] {
  const edits: FieldEdit[] = [];

  const walk = (left: unknown, right: unknown, path: string) => {
    if (left === right) return;
    if (Array.isArray(left) && Array.isArray(right)) {
      const length = Math.min(left.length, right.length);
      for (let index = 0; index < length; index += 1) {
        walk(left[index], right[index], path ? `${path}.${index}` : String(index));
      }
      return;
    }
    if (left && right && typeof left === 'object' && typeof right === 'object') {
      for (const key of Object.keys(right as object)) {
        if (!(key in (left as object))) continue;
        walk(
          (left as Record<string, unknown>)[key],
          (right as Record<string, unknown>)[key],
          path ? `${path}.${key}` : key,
        );
      }
      return;
    }
    if (typeof right === 'object' || typeof left === 'object') return;
    edits.push({ path, before: left as CmsValue, after: right as CmsValue });
  };

  walk(base, next, prefix);
  return edits;
}

export function fieldPathLabel(path: string): string {
  return path
    .split('.')
    .map(segment => {
      if (/^\d+$/.test(segment)) return `#${Number(segment) + 1}`;
      return segment
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/[-_]/g, ' ')
        .replace(/^./, character => character.toUpperCase());
    })
    .join(' › ');
}
