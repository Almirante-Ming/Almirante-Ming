import { describe, expect, test } from 'vitest';
import { buildBadges, coverageColor } from '../../src/lib/badges';
import { parse, pub, priv } from './fixtures/projects';

const R = 'Almirante-Ming/x';

describe('buildBadges', () => {
  test('public project gets language, last commit, stars and license', () => {
    expect(buildBadges(parse(pub())).map((b) => b.src)).toEqual([
      `https://img.shields.io/github/languages/top/${R}`,
      `https://img.shields.io/github/last-commit/${R}`,
      `https://img.shields.io/github/stars/${R}`,
      `https://img.shields.io/github/license/${R}`,
    ]);
  });

  test('codecov coverage adds the official badge linking to codecov', () => {
    const b = buildBadges(parse(pub({ coverage: { codecov: true } })));
    expect(b).toHaveLength(5);
    expect(b[4]).toMatchObject({
      src: `https://codecov.io/gh/${R}/branch/main/graph/badge.svg`,
      href: `https://codecov.io/gh/${R}`,
    });
  });

  test('manual coverage value renders a shields badge', () => {
    const b = buildBadges(parse(pub({ coverage: { value: 82 } })));
    expect(b[4].src).toBe('https://img.shields.io/badge/coverage-82%25-brightgreen');
  });

  test('extra badges come last in their original order', () => {
    const extra = [
      { label: 'CI', src: 'https://e.x/ci.svg' },
      { label: 'Docs', src: 'https://e.x/docs.svg', href: 'https://e.x' },
    ];
    const b = buildBadges(parse(pub({ badges: extra })));
    expect(b.slice(-2)).toEqual(extra);
  });

  test('private project gets no badges', () => {
    expect(buildBadges(parse(priv()))).toEqual([]);
  });

  test('every generated badge has a label', () => {
    for (const b of buildBadges(parse(pub({ coverage: { value: 10 } })))) expect(b.label).not.toBe('');
  });
});

describe('coverageColor', () => {
  test.each([
    [0, 'red'],
    [49, 'red'],
    [50, 'yellow'],
    [79, 'yellow'],
    [80, 'brightgreen'],
    [100, 'brightgreen'],
  ])('%i → %s', (n, color) => expect(coverageColor(n)).toBe(color));
});
