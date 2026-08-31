import type { Json } from '@/lib/api-types';
import type { CmsDocumentContent } from './default-content';

export function cloneContent(value: Json): CmsDocumentContent {
  return JSON.parse(JSON.stringify(value ?? {})) as CmsDocumentContent;
}

export function getAtPath(root: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (current == null) return undefined;
    const key = /^\d+$/.test(segment) ? Number(segment) : segment;
    return (current as Record<string | number, unknown>)[key];
  }, root);
}

export function setAtPath(root: CmsDocumentContent, path: string, value: unknown): CmsDocumentContent {
  const next = cloneContent(root as Json);
  const segments = path.split('.');
  let current: Record<string | number, unknown> = next;
  segments.forEach((segment, index) => {
    const key = /^\d+$/.test(segment) ? Number(segment) : segment;
    if (index === segments.length - 1) current[key] = value;
    else current = current[key] as Record<string | number, unknown>;
  });
  return next;
}

/** The DOM id the field tree renders, so a preview selection can scroll to it. */
export function fieldElementId(path: string) {
  return `field-${path.replaceAll('.', '-')}`;
}

export function fieldLabel(path: string) {
  const leaf = path.split('.').at(-1) ?? path;
  if (/^\d+$/.test(leaf)) return `Item ${Number(leaf) + 1}`;
  return leaf
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[-_]/g, ' ')
    .replace(/^./, character => character.toUpperCase());
}
