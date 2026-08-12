import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONTENT, DEFAULT_DOCUMENTS } from './default-content';

describe('default CMS content', () => {
  it('has one unique document for every public section', () => {
    const keys = DEFAULT_DOCUMENTS.map(document => document.key);
    expect(keys).toEqual(['site', 'about', 'mission', 'values', 'services', 'schedule', 'contact', 'footer']);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('preserves the existing public copy', () => {
    expect(DEFAULT_CONTENT.about.paragraphs).toHaveLength(3);
    expect(DEFAULT_CONTENT.mission.statement).toContain('lasting strength, resilience, and confidence');
    expect(DEFAULT_CONTENT.values.items).toHaveLength(5);
    expect(DEFAULT_CONTENT.services.items).toHaveLength(3);
    expect(DEFAULT_CONTENT.schedule.items).toHaveLength(3);
    expect(DEFAULT_CONTENT.contact.email).toBe('info@loopperiodization.com');
  });

  it('only references checked-in local images in the defaults', () => {
    const urls = [
      DEFAULT_CONTENT.site.logoUrl,
      DEFAULT_CONTENT.about.imageUrl,
      DEFAULT_CONTENT.mission.imageUrl,
      DEFAULT_CONTENT.values.imageUrl,
    ] as string[];
    for (const url of urls) {
      expect(url.startsWith('/')).toBe(true);
      expect(existsSync(resolve(process.cwd(), 'public', url.slice(1)))).toBe(true);
    }
  });

  it('keeps database seeds synchronized with every document key', () => {
    const migration = readFileSync(
      resolve(process.cwd(), 'supabase/migrations/20260812183500_cms.sql'),
      'utf8',
    );
    for (const document of DEFAULT_DOCUMENTS) {
      expect(migration).toContain(`'${document.key}'`);
      expect(migration).toContain(JSON.stringify(document.content).replaceAll("'", "''"));
    }
  });
});
