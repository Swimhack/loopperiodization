/**
 * STRIX source tagger — Vite plugin
 *
 * Annotates every JSX element with the source location it was written at, so
 * the editor can map a clicked DOM node back to an exact file, line and column.
 *
 *   <h3 className="title">Hello</h3>
 *     becomes
 *   <h3 data-strix="src/components/Hero.tsx:21:16" data-strix-el="h3" className="title">Hello</h3>
 *
 * Only enabled for the admin preview and the admin build — the public bundle is
 * never tagged. Register with `enforce: 'pre'` so it runs before the React
 * plugin compiles JSX away.
 */

import { parse } from '@babel/parser';
import MagicString from 'magic-string';

export const STRIX_LOC_ATTR = 'data-strix';
export const STRIX_EL_ATTR = 'data-strix-el';

export interface TagOptions {
  /** Project root; locations are emitted relative to it. */
  root?: string;
  /** Skip elements whose JSX name matches. Fragments are always skipped. */
  exclude?: string[];
}

export interface SourceLocation {
  path: string;
  line: number;
  column: number;
}

const DEFAULT_EXCLUDE = ['Fragment', 'React.Fragment', 'StrictMode', 'React.StrictMode'];

/** `src/components/Hero.tsx:21:16` -> structured location. */
export function parseLocation(value: string): SourceLocation | null {
  const m = /^(.*):(\d+):(\d+)$/.exec(value);
  if (!m) return null;
  const line = Number(m[2]);
  const column = Number(m[3]);
  if (!m[1] || !Number.isFinite(line) || !Number.isFinite(column)) return null;
  return { path: m[1], line, column };
}

function jsxName(node: any): string {
  const n = node?.name;
  if (!n) return '';
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') {
    const parts: string[] = [];
    let cur: any = n;
    while (cur?.type === 'JSXMemberExpression') { parts.unshift(cur.property.name); cur = cur.object; }
    if (cur?.type === 'JSXIdentifier') parts.unshift(cur.name);
    return parts.join('.');
  }
  if (n.type === 'JSXNamespacedName') return `${n.namespace.name}:${n.name.name}`;
  return '';
}

/** Walk the AST collecting JSXOpeningElement nodes, without pulling in @babel/traverse. */
function collectOpeningElements(ast: unknown): any[] {
  const found: any[] = [];
  const seen = new Set<unknown>();
  const stack: unknown[] = [ast];
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object' || seen.has(node)) continue;
    seen.add(node);
    if (Array.isArray(node)) { stack.push(...node); continue; }
    const n = node as Record<string, unknown>;
    if (n.type === 'JSXOpeningElement') found.push(n);
    for (const key of Object.keys(n)) {
      if (key === 'loc' || key === 'leadingComments' || key === 'trailingComments') continue;
      const child = n[key];
      if (child && typeof child === 'object') stack.push(child);
    }
  }
  return found;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

/**
 * Inject source-location attributes into every JSX element of one module.
 * Returns null when there is nothing to tag, so callers can skip the module.
 */
export function tagSource(
  code: string,
  relativePath: string,
  options: TagOptions = {},
): { code: string; map: ReturnType<MagicString['generateMap']>; count: number } | null {
  const exclude = new Set([...DEFAULT_EXCLUDE, ...(options.exclude ?? [])]);

  const ast = parse(code, {
    sourceType: 'module',
    allowReturnOutsideFunction: true,
    plugins: ['jsx', 'typescript', 'decorators-legacy', 'classProperties'],
  });

  const elements = collectOpeningElements(ast);
  if (!elements.length) return null;

  const s = new MagicString(code);
  let count = 0;

  for (const el of elements) {
    const name = jsxName(el);
    if (!name || exclude.has(name)) continue;

    // Never overwrite an existing tag (e.g. a module processed twice).
    const attrs = (el.attributes ?? []) as any[];
    const alreadyTagged = attrs.some(
      a => a.type === 'JSXAttribute' && a.name?.name === STRIX_LOC_ATTR,
    );
    if (alreadyTagged) continue;

    const line = el.loc?.start?.line;
    const column = el.loc?.start?.column;
    const nameEnd = el.name?.end;
    if (typeof line !== 'number' || typeof column !== 'number' || typeof nameEnd !== 'number') continue;

    const loc = `${relativePath}:${line}:${column}`;
    s.appendLeft(nameEnd, ` ${STRIX_LOC_ATTR}="${escapeAttr(loc)}" ${STRIX_EL_ATTR}="${escapeAttr(name)}"`);
    count++;
  }

  if (!count) return null;

  return {
    code: s.toString(),
    map: s.generateMap({ source: relativePath, hires: true }),
    count,
  };
}

/** Minimal shape of the Vite plugin we return, so this file needs no vite dependency. */
interface VitePluginLike {
  name: string;
  enforce: 'pre';
  apply?: (config: unknown, env: { command: string }) => boolean;
  transform(code: string, id: string): { code: string; map: unknown } | null;
}

/**
 * Vite plugin factory.
 *
 *   import { strixTagger } from './strix-tagger';
 *   plugins: [strixTagger({ root: __dirname }), react()]
 */
export function strixTagger(options: TagOptions = {}): VitePluginLike {
  const root = (options.root ?? process.cwd()).replace(/\/+$/, '');

  return {
    name: 'strix-tagger',
    enforce: 'pre',

    transform(code: string, id: string) {
      const file = id.split('?')[0];
      if (!/\.[jt]sx$/.test(file)) return null;
      if (file.includes('/node_modules/')) return null;

      const relativePath = file.startsWith(root + '/') ? file.slice(root.length + 1) : file;

      try {
        const result = tagSource(code, relativePath, options);
        return result ? { code: result.code, map: result.map } : null;
      } catch {
        // A parse failure must never break the build; ship the module untagged.
        return null;
      }
    },
  };
}

export default strixTagger;
