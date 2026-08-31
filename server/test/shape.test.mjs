import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sameShape } from '../src/shape.mjs';
import { PatchError, applyChanges, getAtPath } from '../src/patch.mjs';

describe('sameShape', () => {
  it('accepts identical objects', () => {
    const value = { heading: 'Hi', items: [{ title: 'A' }, { title: 'B' }] };
    assert.equal(sameShape(value, structuredClone(value)), true);
  });

  it('accepts rewritten string values', () => {
    assert.equal(
      sameShape({ heading: 'Old' }, { heading: 'New copy, same key' }),
      true,
    );
  });

  it('rejects a renamed key', () => {
    assert.equal(sameShape({ heading: 'Hi' }, { title: 'Hi' }), false);
  });

  it('rejects an added key', () => {
    assert.equal(sameShape({ heading: 'Hi' }, { heading: 'Hi', extra: 'no' }), false);
  });

  it('rejects a dropped array element', () => {
    assert.equal(sameShape({ items: ['a', 'b'] }, { items: ['a'] }), false);
  });

  it('rejects a type change', () => {
    assert.equal(sameShape({ count: 1 }, { count: '1' }), false);
  });

  it('rejects a nested object becoming an array', () => {
    assert.equal(sameShape({ card: { title: 'A' } }, { card: ['A'] }), false);
  });

  it('rejects a null replacing a string', () => {
    assert.equal(sameShape({ heading: 'Hi' }, { heading: null }), false);
  });

  it('accepts the same keys in a different order', () => {
    assert.equal(sameShape({ a: '1', b: '2' }, { b: '2', a: '1' }), true);
  });
});

const DOCUMENT = Object.freeze({
  heading: 'My Values',
  order: 2,
  live: true,
  items: [
    { title: 'Equanimity', description: 'Stay steady.' },
    { title: 'Gratitude', description: 'It follows.' },
  ],
  imageUrl: '/lovable-uploads/about-image.jpg',
});

describe('applyChanges', () => {
  it('rewrites a leaf without touching the rest', () => {
    const { content, applied } = applyChanges(DOCUMENT, [{ path: 'items.0.description', value: 'Stay level.' }]);

    assert.equal(content.items[0].description, 'Stay level.');
    assert.equal(content.items[1].description, 'It follows.');
    assert.equal(content.heading, 'My Values');
    assert.deepEqual(applied, [
      { path: 'items.0.description', before: 'Stay steady.', after: 'Stay level.' },
    ]);
    assert.equal(sameShape(DOCUMENT, content), true);
  });

  it('leaves the original document alone', () => {
    applyChanges(DOCUMENT, [{ path: 'heading', value: 'Changed' }]);
    assert.equal(DOCUMENT.heading, 'My Values');
  });

  it('applies several changes as one set', () => {
    const { applied } = applyChanges(DOCUMENT, [
      { path: 'heading', value: 'The Loop' },
      { path: 'order', value: 3 },
      { path: 'live', value: false },
    ]);
    assert.deepEqual(applied.map(change => change.path), ['heading', 'order', 'live']);
  });

  it('skips a change that matches what is already there', () => {
    const { applied } = applyChanges(DOCUMENT, [
      { path: 'heading', value: 'My Values' },
      { path: 'order', value: 9 },
    ]);
    assert.deepEqual(applied.map(change => change.path), ['order']);
  });

  const rejected = [
    ['an unknown key', [{ path: 'subheading', value: 'no' }]],
    ['a nested unknown key', [{ path: 'items.0.subtitle', value: 'no' }]],
    ['an index past the end of a list', [{ path: 'items.2.title', value: 'no' }]],
    ['a whole section', [{ path: 'items.0', value: 'no' }]],
    ['an object as a value', [{ path: 'heading', value: { text: 'no' } }]],
    ['a list as a value', [{ path: 'heading', value: ['no'] }]],
    ['a null as a value', [{ path: 'heading', value: null }]],
    ['a number replacing a string', [{ path: 'heading', value: 7 }]],
    ['a string replacing a number', [{ path: 'order', value: '3' }]],
    ['a prototype walk', [{ path: '__proto__.polluted', value: 'no' }]],
    ['a path into a string', [{ path: 'heading.length', value: 3 }]],
    ['an empty change set', []],
    ['a change with no path', [{ value: 'no' }]],
    ['changes that alter nothing', [{ path: 'heading', value: 'My Values' }]],
  ];

  for (const [description, changes] of rejected) {
    it(`rejects ${description}`, () => {
      assert.throws(() => applyChanges(DOCUMENT, changes), PatchError);
    });
  }

  it('does not pollute Object.prototype', () => {
    assert.throws(() => applyChanges(DOCUMENT, [{ path: '__proto__.polluted', value: 'yes' }]), PatchError);
    assert.equal({}.polluted, undefined);
  });
});

describe('getAtPath', () => {
  it('reads a nested leaf', () => {
    assert.equal(getAtPath(DOCUMENT, 'items.1.title'), 'Gratitude');
  });

  it('throws on a path that does not exist', () => {
    assert.throws(() => getAtPath(DOCUMENT, 'items.5.title'), PatchError);
  });
});
