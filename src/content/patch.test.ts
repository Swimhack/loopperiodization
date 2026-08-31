import { describe, expect, it } from 'vitest';
import {
  applyEdits,
  diffLeaves,
  fieldPathLabel,
  parsePath,
  readPath,
  sameShape,
  writePath,
} from './patch';
import type { CmsDocumentContent } from './default-content';

const DOCUMENT: CmsDocumentContent = {
  heading: 'Performance & Recovery',
  order: 2,
  featured: true,
  missing: null,
  paragraphs: ['First paragraph.', 'Second paragraph.'],
  cards: [
    { title: 'Coaching', body: 'Individualised programming.' },
    { title: 'Massage', body: 'Licensed massage therapy.' },
  ],
};

const original = () => structuredClone(DOCUMENT);

describe('sameShape', () => {
  it('accepts rewritten text and identical structure', () => {
    const next = original();
    next.heading = 'Performance and Recovery';
    (next.paragraphs as string[])[0] = 'Rewritten.';
    expect(sameShape(DOCUMENT, next)).toBe(true);
  });

  it('rejects added, renamed, and removed keys', () => {
    expect(sameShape({ a: '1' }, { a: '1', b: '2' })).toBe(false);
    expect(sameShape({ a: '1' }, { b: '1' })).toBe(false);
    expect(sameShape({ a: '1', b: '2' }, { a: '1' })).toBe(false);
  });

  it('rejects a resized array', () => {
    expect(sameShape({ items: ['a', 'b'] }, { items: ['a'] })).toBe(false);
    expect(sameShape({ items: ['a'] }, { items: ['a', 'b'] })).toBe(false);
  });

  it('rejects a changed type at any depth', () => {
    expect(sameShape({ count: 1 }, { count: '1' })).toBe(false);
    expect(sameShape({ card: { title: 'A' } }, { card: ['A'] })).toBe(false);
    expect(sameShape({ nested: { deep: { value: true } } }, { nested: { deep: { value: 'true' } } })).toBe(false);
  });

  it('treats null as structure', () => {
    expect(sameShape({ value: null }, { value: 'text' })).toBe(false);
    expect(sameShape({ value: null }, { value: null })).toBe(true);
  });

  it('agrees with the server on the reference document', () => {
    // The same cases server/test/ai.test.mjs asserts, so the two halves of the
    // contract cannot drift apart unnoticed.
    const value = { heading: 'Hi', items: [{ title: 'A' }, { title: 'B' }] };
    expect(sameShape(value, structuredClone(value))).toBe(true);
    expect(sameShape({ heading: 'Old' }, { heading: 'New copy, same key' })).toBe(true);
    expect(sameShape({ heading: 'Hi' }, { title: 'Hi' })).toBe(false);
  });
});

describe('parsePath and readPath', () => {
  it('reads nested leaves', () => {
    expect(readPath(DOCUMENT, 'cards.1.body')).toBe('Licensed massage therapy.');
    expect(readPath(DOCUMENT, 'paragraphs.0')).toBe('First paragraph.');
  });

  it('refuses paths that are not plain field paths', () => {
    for (const path of ['', '../x', 'cards[0]', 'a..b', 'a.b()']) {
      expect(parsePath(path)).toBeNull();
      expect(readPath(DOCUMENT, path)).toBeUndefined();
    }
  });

  it('returns undefined for paths that do not exist', () => {
    expect(readPath(DOCUMENT, 'cards.9.title')).toBeUndefined();
    expect(readPath(DOCUMENT, 'cards.title')).toBeUndefined();
    expect(readPath(DOCUMENT, 'heading.length')).toBeUndefined();
  });
});

describe('writePath', () => {
  it('returns a new document and leaves the original alone', () => {
    const input = original();
    const next = writePath(input, 'cards.0.title', 'Coaching & Programming');
    expect((next.cards as Array<{ title: string }>)[0].title).toBe('Coaching & Programming');
    expect(input).toEqual(DOCUMENT);
  });

  it('refuses to build a path that does not exist', () => {
    const input = original();
    expect(writePath(input, 'cards.9.title', 'x')).toBe(input);
    expect(writePath(input, 'heading.nested', 'x')).toBe(input);
  });
});

describe('applyEdits', () => {
  it('applies text edits and preserves the document shape', () => {
    const input = original();
    const { content, applied, skipped } = applyEdits(input, [
      { path: 'paragraphs.1', before: 'Second paragraph.', after: 'A tighter second paragraph.' },
      { path: 'cards.0.body', before: 'Individualised programming.', after: 'Programming built on kinesiology.' },
    ]);

    expect(applied).toHaveLength(2);
    expect(skipped).toHaveLength(0);
    expect((content.paragraphs as string[])[1]).toBe('A tighter second paragraph.');
    expect(sameShape(input, content)).toBe(true);
    expect(input).toEqual(DOCUMENT);
  });

  it('skips an edit whose field no longer exists', () => {
    const { applied, skipped } = applyEdits(original(), [
      { path: 'tagline', before: '', after: 'Invented field' },
      { path: 'paragraphs.5', before: '', after: 'Invented paragraph' },
    ]);
    expect(applied).toHaveLength(0);
    expect(skipped.map(edit => edit.path)).toEqual(['tagline', 'paragraphs.5']);
  });

  it('skips an edit that would change a type or replace structure', () => {
    const { content, skipped } = applyEdits(original(), [
      { path: 'order', before: 2, after: 'two' as never },
      { path: 'featured', before: true, after: 'yes' as never },
      { path: 'missing', before: null, after: 'something' },
      { path: 'cards.0', before: null, after: 'flattened' },
    ]);
    expect(skipped).toHaveLength(4);
    expect(content).toEqual(DOCUMENT);
  });

  it('applies what fits and skips what does not, in one patch', () => {
    const { content, applied, skipped } = applyEdits(original(), [
      { path: 'heading', before: DOCUMENT.heading as string, after: 'Performance and Recovery' },
      { path: 'nope', before: '', after: 'x' },
    ]);
    expect(applied.map(edit => edit.path)).toEqual(['heading']);
    expect(skipped.map(edit => edit.path)).toEqual(['nope']);
    expect(content.heading).toBe('Performance and Recovery');
  });

  it('skips an edit whose value already matches', () => {
    const { applied, skipped } = applyEdits(original(), [
      { path: 'heading', before: 'x', after: DOCUMENT.heading as string },
    ]);
    expect(applied).toHaveLength(0);
    expect(skipped).toHaveLength(1);
  });
});

describe('diffLeaves', () => {
  it('reports only changed leaves', () => {
    const next = original();
    next.heading = 'Changed heading';
    (next.cards as Array<{ body: string }>)[1].body = 'Changed body';

    expect(diffLeaves(DOCUMENT, next)).toEqual([
      { path: 'heading', before: 'Performance & Recovery', after: 'Changed heading' },
      { path: 'cards.1.body', before: 'Licensed massage therapy.', after: 'Changed body' },
    ]);
  });

  it('reports nothing for identical documents', () => {
    expect(diffLeaves(DOCUMENT, original())).toEqual([]);
  });

  it('produces paths that applyEdits can replay', () => {
    const next = original();
    (next.paragraphs as string[])[0] = 'Replayed.';
    const edits = diffLeaves(DOCUMENT, next);
    const { content, applied } = applyEdits(original(), edits);
    expect(applied).toHaveLength(1);
    expect(content).toEqual(next);
  });

  it('ignores structural differences rather than reporting them as edits', () => {
    expect(diffLeaves({ a: 'x' }, { a: 'x', b: 'y' })).toEqual([]);
    expect(diffLeaves({ items: ['a', 'b'] }, { items: ['a'] })).toEqual([]);
    expect(diffLeaves({ a: 'x' }, { a: { nested: 'x' } })).toEqual([]);
  });
});

describe('fieldPathLabel', () => {
  it('reads as a field name, not as a path', () => {
    expect(fieldPathLabel('heading')).toBe('Heading');
    expect(fieldPathLabel('headingAccent')).toBe('Heading Accent');
    expect(fieldPathLabel('paragraphs.1')).toBe('Paragraphs › #2');
    expect(fieldPathLabel('cards.0.body')).toBe('Cards › #1 › Body');
  });
});
