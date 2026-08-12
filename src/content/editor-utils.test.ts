import { describe, expect, it } from 'vitest';
import { cloneContent, fieldLabel, getAtPath, setAtPath } from './editor-utils';

describe('CMS editor utilities', () => {
  const content = {
    heading: 'Original',
    cards: [
      { title: 'First', body: 'One' },
      { title: 'Second', body: 'Two' },
    ],
  };

  it('reads nested object and array paths', () => {
    expect(getAtPath(content, 'heading')).toBe('Original');
    expect(getAtPath(content, 'cards.1.title')).toBe('Second');
    expect(getAtPath(content, 'cards.9.title')).toBeUndefined();
  });

  it('updates nested values without mutating the original draft', () => {
    const updated = setAtPath(content, 'cards.1.title', 'Updated');
    expect(getAtPath(updated, 'cards.1.title')).toBe('Updated');
    expect(content.cards[1].title).toBe('Second');
  });

  it('deep-clones JSON content', () => {
    const cloned = cloneContent(content);
    (cloned.cards as Array<{ title: string }>)[0].title = 'Changed';
    expect(content.cards[0].title).toBe('First');
  });

  it('turns content paths into readable labels', () => {
    expect(fieldLabel('headingAccent')).toBe('Heading Accent');
    expect(fieldLabel('cards.0')).toBe('Item 1');
    expect(fieldLabel('booking_url')).toBe('Booking url');
  });
});
