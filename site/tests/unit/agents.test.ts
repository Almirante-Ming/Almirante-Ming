import { describe, expect, test } from 'vitest';
import { SITE_URL, projectUrl, rawMarkdown, llmsTxt } from '../../src/lib/agents';
import { parse, pub, priv } from './fixtures/projects';

describe('projectUrl', () => {
  test('html and md urls are absolute and include the base', () => {
    expect(projectUrl('rose', 'html')).toBe('https://almirante-ming.github.io/Almirante-Ming/projects/rose/');
    expect(projectUrl('rose', 'md')).toBe('https://almirante-ming.github.io/Almirante-Ming/projects/rose.md');
    expect(SITE_URL.endsWith('/Almirante-Ming/')).toBe(true);
  });
});

describe('rawMarkdown', () => {
  test('public project returns the original file untouched', () => {
    expect(rawMarkdown(parse(pub()), 'X')).toBe('X');
  });

  test('private project returns only whitelisted fields and no body', () => {
    const out = rawMarkdown(
      parse(priv({ title: 'Orchid', stack: ['Kotlin'] })),
      '---\nsecret: y\n---\ncorpo interno',
    );
    expect(out).toContain('title: "Orchid"');
    expect(out).toContain('summary: "Projeto em desenvolvimento."');
    expect(out).toContain('"Kotlin"');
    expect(out).toContain('status: wip');
    expect(out).toContain('visibility: private');
    expect(out).not.toContain('secret');
    expect(out).not.toContain('corpo');
  });

  test('private frontmatter quotes strings safely', () => {
    const out = rawMarkdown(parse(priv({ title: 'A: "b"' })), '');
    expect(out).toContain('title: "A: \\"b\\""');
  });
});

describe('llmsTxt', () => {
  const entries = [
    { slug: 'zeta', data: parse(pub({ title: 'Zeta', summary: 'Z.' })) },
    { slug: 'alfa', data: parse(pub({ title: 'Alfa', summary: 'A.' })) },
    { slug: 'first', data: parse(pub({ title: 'Primeiro', summary: 'P.', order: 1 })) },
    { slug: 'orchid', data: parse(priv({ title: 'Orchid' })) },
  ];
  const out = llmsTxt({ name: 'Almirante Ming', role: 'Systems developer' }, entries);
  const lines = out.split('\n');

  test('starts with name heading and role quote', () => {
    expect(lines[0]).toBe('# Almirante Ming');
    expect(out).toContain('\n> Systems developer\n');
  });

  test('one entry line per project, ordered by order then title', () => {
    const items = lines.filter((l) => l.startsWith('- ['));
    expect(items.map((l) => l.match(/^- \[([^\]]+)\]/)![1])).toEqual(['Primeiro', 'Alfa', 'Orchid', 'Zeta']);
    expect(items[1]).toBe(`- [Alfa](${SITE_URL}projects/alfa.md): A.`);
  });

  test('private entries are flagged', () => {
    expect(lines.find((l) => l.startsWith('- [Orchid]'))).toMatch(/ \(privado\)$/);
  });

  test('every link is absolute with the site base and points to raw md', () => {
    const links = [...out.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(0);
    for (const l of links) {
      expect(l.startsWith('https://almirante-ming.github.io/Almirante-Ming/projects/')).toBe(true);
      expect(l.endsWith('.md')).toBe(true);
    }
  });
});
