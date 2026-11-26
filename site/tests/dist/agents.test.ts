import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { existsDist, projectEntries, readDist, SITE_ROOT } from './helpers';

test('llms.txt lists every project', () => {
  expect(existsDist('llms.txt')).toBe(true);
  const lines = readDist('llms.txt').split('\n').filter((l) => l.startsWith('- ['));
  expect(lines).toHaveLength(projectEntries.length);
});

test('public raw markdown is byte-identical to the source file', () => {
  const src = readFileSync(join(SITE_ROOT, 'src/content/projects/rose.md'), 'utf8');
  expect(readDist('projects/rose.md')).toBe(src);
});

test('private raw markdown only carries whitelisted frontmatter', () => {
  const md = readDist('projects/orchid.md');
  const keys = [...md.matchAll(/^(\w+):/gm)].map((m) => m[1]);
  expect(keys.sort()).toEqual(['stack', 'status', 'summary', 'title', 'visibility']);
  expect(md.trim().endsWith('---')).toBe(true);
});

test('home links to llms.txt', () => {
  expect(readDist('index.html')).toContain('href="/Almirante-Ming/llms.txt"');
});
