import { describe, expect, test } from 'vitest';
import { attrUrls, BASE, distFiles, existsDist, projectEntries, readDist } from './helpers';

const pages = distFiles('.html');

function resolveInternal(url: string): string {
  const path = decodeURIComponent(url.split(/[?#]/)[0].slice(BASE.length));
  if (path === '' || path.endsWith('/')) return `${path}index.html`;
  return path;
}

describe.each(pages)('%s', (page) => {
  const internal = attrUrls(readDist(page)).filter((u) => u.startsWith('/'));

  test('internal links carry the base path', () => {
    for (const u of internal) expect(u.startsWith(BASE), u).toBe(true);
  });

  test('internal links resolve to built files', () => {
    for (const u of internal.filter((u) => u.startsWith(BASE))) {
      const target = resolveInternal(u);
      expect(existsDist(target) || existsDist(`${target}/index.html`), `${u} → ${target}`).toBe(true);
    }
  });
});

test.each(projectEntries.map((e) => e.slug))('%s has an HTML page and a raw .md', (slug) => {
  expect(existsDist(`projects/${slug}/index.html`)).toBe(true);
  expect(existsDist(`projects/${slug}.md`)).toBe(true);
});

describe('raw markdown served to agents', () => {
  const mdFiles = distFiles('.md').filter((f) => f.startsWith('projects/'));

  test.each(mdFiles)('%s: relative and base links resolve from the .md URL', (file) => {
    const md = readDist(file);
    const links = [...md.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]).filter((u) => !/^[a-z]+:/i.test(u) && !u.startsWith('#'));
    for (const link of links) {
      const resolved = new URL(link, `https://x${BASE}${file}`).pathname;
      expect(resolved.startsWith(BASE), `${link} escapes the base`).toBe(true);
      const target = resolveInternal(resolved);
      expect(existsDist(target) || existsDist(`${target}/index.html`), `${file}: ${link} → ${target}`).toBe(true);
    }
  });
});
