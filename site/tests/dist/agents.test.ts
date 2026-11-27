import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { existsDist, projectEntries, readDist, SITE_ROOT } from './helpers';

test('llms.txt lists every project', () => {
  expect(existsDist('llms.txt')).toBe(true);
  const lines = readDist('llms.txt').split('\n').filter((l) => l.startsWith('- ['));
  expect(lines).toHaveLength(projectEntries.length);
});

const publicSlugs = projectEntries.filter((e) => e.data.visibility !== 'private').map((e) => e.slug);
const privateSlugs = projectEntries.filter((e) => e.data.visibility === 'private').map((e) => e.slug);

test.each(publicSlugs)('%s: public raw markdown is byte-identical to the source file', (slug) => {
  const src = readFileSync(join(SITE_ROOT, `src/content/projects/${slug}.md`), 'utf8');
  expect(readDist(`projects/${slug}.md`)).toBe(src);
});

test.each(privateSlugs)('%s: private raw markdown only carries whitelisted frontmatter', (slug) => {
  const md = readDist(`projects/${slug}.md`);
  const keys = [...md.matchAll(/^(\w+):/gm)].map((m) => m[1]);
  expect(keys.sort()).toEqual(['stack', 'status', 'summary', 'title', 'visibility']);
  expect(md.trim().endsWith('---')).toBe(true);
});

test('home links to llms.txt', () => {
  expect(readDist('index.html')).toContain('href="/Almirante-Ming/llms.txt"');
});
