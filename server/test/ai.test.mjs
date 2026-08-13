import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sameShape } from '../src/shape.mjs';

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
});
