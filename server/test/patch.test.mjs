import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyEdits, getAtPath, leafEntries, parsePath } from '../src/patch.mjs';
import { sameShape } from '../src/shape.mjs';

const DOCUMENT = Object.freeze({
  eyebrow: 'About',
  heading: 'Performance & Recovery',
  imageUrl: '/lovable-uploads/coach-taylor.jpg',
  featured: true,
  order: 2,
  missing: null,
  paragraphs: ['First paragraph.', 'Second paragraph.'],
  cards: [
    { title: 'Coaching', body: 'Individualised programming.' },
    { title: 'Massage', body: 'Licensed massage therapy.' },
  ],
});

function original() {
  return structuredClone(DOCUMENT);
}

describe('parsePath', () => {
  it('splits object keys and array indices', () => {
    assert.deepEqual(parsePath('cards.0.title'), ['cards', 0, 'title']);
  });

  it('rejects traversal and expression syntax', () => {
    for (const path of ['../secret', 'cards[0]', 'a..b', '', 'a.b()']) {
      assert.throws(() => parsePath(path), { status: 400 });
    }
  });
});

describe('getAtPath', () => {
  it('reads nested leaves', () => {
    assert.equal(getAtPath(DOCUMENT, 'cards.1.body'), 'Licensed massage therapy.');
  });

  it('returns undefined rather than throwing for absent paths', () => {
    assert.equal(getAtPath(DOCUMENT, 'cards.9.body'), undefined);
    assert.equal(getAtPath(DOCUMENT, 'heading.nested'), undefined);
  });

  it('does not read an object key through an array index', () => {
    assert.equal(getAtPath(DOCUMENT, 'cards.title'), undefined);
  });
});

describe('applyEdits', () => {
  it('rewrites text and reports an exact diff', () => {
    const { content, diff } = applyEdits(original(), [
      { path: 'paragraphs.0', value: 'Tighter first paragraph.' },
      { path: 'cards.1.body', value: 'Sports, deep tissue, and spa work.' },
    ]);

    assert.equal(content.paragraphs[0], 'Tighter first paragraph.');
    assert.equal(content.cards[1].body, 'Sports, deep tissue, and spa work.');
    assert.deepEqual(diff, [
      { path: 'paragraphs.0', before: 'First paragraph.', after: 'Tighter first paragraph.' },
      {
        path: 'cards.1.body',
        before: 'Licensed massage therapy.',
        after: 'Sports, deep tissue, and spa work.',
      },
    ]);
  });

  it('leaves the input untouched', () => {
    const input = original();
    applyEdits(input, [{ path: 'heading', value: 'Changed' }]);
    assert.deepEqual(input, DOCUMENT);
  });

  it('produces a document of the same shape', () => {
    const input = original();
    const { content } = applyEdits(input, [{ path: 'cards.0.title', value: 'Coaching & Programming' }]);
    assert.equal(sameShape(input, content), true);
  });

  it('rejects a path that does not exist', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'subheading', value: 'New' }]), {
      status: 422,
      message: /No field exists/,
    });
  });

  it('rejects an array index beyond the end', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'paragraphs.2', value: 'Third' }]), {
      status: 422,
      message: /No field exists/,
    });
  });

  it('rejects replacing an object or an array', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'cards.0', value: 'flattened' }]), {
      status: 422,
      message: /not an editable text field/,
    });
    assert.throws(() => applyEdits(original(), [{ path: 'paragraphs', value: 'flattened' }]), {
      status: 422,
      message: /not an editable text field/,
    });
  });

  it('rejects editing a null field', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'missing', value: 'something' }]), {
      status: 422,
      message: /not an editable text field/,
    });
  });

  it('rejects a type change', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'order', value: 'two' }]), {
      status: 422,
      message: /cannot become a string/,
    });
    assert.throws(() => applyEdits(original(), [{ path: 'featured', value: 'yes' }]), {
      status: 422,
      message: /cannot become a string/,
    });
  });

  it('rejects a nested object as a value', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'heading', value: { text: 'x' } }]), {
      status: 422,
      message: /cannot become a object/,
    });
  });

  it('rejects the same path twice', () => {
    assert.throws(
      () =>
        applyEdits(original(), [
          { path: 'heading', value: 'One' },
          { path: 'heading', value: 'Two' },
        ]),
      { status: 422, message: /appears twice/ },
    );
  });

  it('rejects a patch that changes nothing', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'heading', value: DOCUMENT.heading }]), {
      status: 422,
      message: /would not change anything/,
    });
  });

  it('drops unchanged edits from the diff', () => {
    const { diff } = applyEdits(original(), [
      { path: 'heading', value: DOCUMENT.heading },
      { path: 'eyebrow', value: 'Who I am' },
    ]);
    assert.deepEqual(
      diff.map(edit => edit.path),
      ['eyebrow'],
    );
  });

  it('rejects an empty or oversized patch', () => {
    assert.throws(() => applyEdits(original(), []), { status: 400 });
    const many = Array.from({ length: 41 }, (_, index) => ({ path: `p${index}`, value: 'x' }));
    assert.throws(() => applyEdits(original(), many), { status: 422, message: /at most 40/ });
  });

  it('rejects text beyond the length ceiling', () => {
    assert.throws(() => applyEdits(original(), [{ path: 'heading', value: 'x'.repeat(8001) }]), {
      status: 422,
      message: /too long/,
    });
  });
});

describe('leafEntries', () => {
  it('lists every scalar leaf as a patchable path', () => {
    const paths = leafEntries(DOCUMENT).map(([path]) => path);
    assert.ok(paths.includes('paragraphs.1'));
    assert.ok(paths.includes('cards.0.body'));
    assert.ok(paths.includes('featured'));
    // Nulls are structure, not copy, so they are not offered as editable.
    assert.ok(!paths.includes('missing'));
  });

  it('produces paths that applyEdits accepts', () => {
    for (const [path, value] of leafEntries(DOCUMENT)) {
      if (typeof value !== 'string') continue;
      assert.doesNotThrow(() => applyEdits(original(), [{ path, value: `${value} edited` }]));
    }
  });
});
