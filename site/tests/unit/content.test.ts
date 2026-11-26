import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';
import { describe, expect, test } from 'vitest';
import { aboutSchema, validatePrivateBody } from '../../src/lib/schema';
import { schema } from './fixtures/projects';

const dir = join(__dirname, '../../src/content/projects');
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));
const entries = files.map((f) => {
  const { data, content } = matter(readFileSync(join(dir, f), 'utf8'));
  return { slug: f.replace(/\.md$/, ''), data, content };
});
const slugs = new Set(entries.map((e) => e.slug));

const EXPECTED = [
  'rose', 'tinto', 'django-agnostic-db-manager', 'prosecco', 'lychee', 'pega-voo', 'capybank',
  'b3-decompiled', 'qbitswarm', 'ztos', 'takedawn', 'orchid', 'wistoria', 'loudiction',
];

describe('project content', () => {
  test('has exactly the initial project set', () => {
    expect([...slugs].sort()).toEqual([...EXPECTED].sort());
  });

  test.each(entries.map((e) => [e.slug, e]))('%s: slug is kebab-case', (slug) => {
    expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test.each(entries.map((e) => [e.slug, e]))('%s: frontmatter passes the schema', (_s, e) => {
    const r = schema.safeParse(e.data);
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });

  test.each(entries.filter((e) => e.data.visibility === 'private').map((e) => [e.slug, e]))(
    '%s: private body follows the rules',
    (_s, e) => expect(validatePrivateBody(e.content)).toBeNull(),
  );

  test.each(entries.map((e) => [e.slug, e]))('%s: related slugs exist', (_s, e) => {
    for (const r of e.data.links?.related ?? []) expect(slugs.has(r), `unknown related "${r}"`).toBe(true);
  });

  test('wistoria, orchid and loudiction are private', () => {
    for (const s of ['wistoria', 'orchid', 'loudiction']) {
      expect(entries.find((e) => e.slug === s)?.data.visibility).toBe('private');
    }
  });
});

test('about.md passes the about schema', () => {
  const { data } = matter(readFileSync(join(__dirname, '../../src/content/about.md'), 'utf8'));
  const r = aboutSchema.safeParse(data);
  expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
});
