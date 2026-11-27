import { describe, expect, test } from 'vitest';
import { distFiles, existsDist, PRIVATE_SLUGS, projectEntries, readDist } from './helpers';

const sharedFiles = ['index.html', 'llms.txt'];

describe.each(PRIVATE_SLUGS)('private project %s', (slug) => {
  const files = [...sharedFiles, `projects/${slug}/index.html`, `projects/${slug}.md`];
  const patterns = [
    new RegExp(`github\\.com/Almirante-Ming/${slug}\\b`, 'i'),
    new RegExp(`codecov\\.io/gh/Almirante-Ming/${slug}\\b`, 'i'),
    new RegExp(`img\\.shields\\.io/github/[^"]*/Almirante-Ming/${slug}\\b`, 'i'),
  ];

  test.each(files)('%s does not reference the private repo', (file) => {
    const text = readDist(file);
    for (const p of patterns) expect(text, `${file} matches ${p}`).not.toMatch(p);
  });

  test('project page main has no external links', () => {
    const html = readDist(`projects/${slug}/index.html`);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    expect(main).not.toMatch(/<a[^>]+href="https?:/i);
  });

  // The placeholder cover.svg is generated only for projects without a real cover image.
  const hasCover = Boolean(projectEntries.find((e) => e.slug === slug)?.data.cover);
  const urlFree = [`projects/${slug}.md`, ...(hasCover ? [] : [`projects/${slug}/cover.svg`])];

  test('placeholder cover exists exactly when there is no cover image', () => {
    expect(existsDist(`projects/${slug}/cover.svg`)).toBe(!hasCover);
  });

  test.each(urlFree)('%s contains no URL at all', (file) => {
    const text = readDist(file).replace('http://www.w3.org/2000/svg', '');
    expect(text).not.toMatch(/https?:\/\/|www\./i);
  });

  test('no built file anywhere references the private repo', () => {
    for (const f of [...distFiles('.html'), ...distFiles('.md'), ...distFiles('.txt')]) {
      expect(readDist(f), f).not.toMatch(patterns[0]);
    }
  });
});
