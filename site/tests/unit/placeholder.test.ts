import { describe, expect, test } from 'vitest';
import { placeholderSvg, placeholderVersion } from '../../src/lib/placeholder';

test('renders an SVG with title and stack', () => {
  const svg = placeholderSvg('Rose', ['TypeScript', 'Expo']);
  expect(svg.startsWith('<svg')).toBe(true);
  expect(svg).toContain('Rose');
  expect(svg).toContain('TypeScript · Expo');
  expect(svg).toContain('viewBox="0 0 1200 630"');
});

test('escapes XML special characters in title and stack', () => {
  const svg = placeholderSvg('A & <B> "C"', ["Go's"]);
  expect(svg).toContain('A &amp; &lt;B&gt; &quot;C&quot;');
  expect(svg).toContain('Go&#39;s');
  expect(svg).not.toContain('<B>');
  expect(svg).not.toMatch(/&(?!amp;|lt;|gt;|quot;|#39;)/);
});

describe('placeholderVersion', () => {
  test('is stable for the same title and stack', () => {
    expect(placeholderVersion('ztOS', ['C', 'Qt'])).toBe(placeholderVersion('ztOS', ['C', 'Qt']));
  });

  test('changes when the stack or title changes', () => {
    const base = placeholderVersion('ztOS', ['C', 'Qt']);
    expect(placeholderVersion('ztOS', ['C', 'Rust'])).not.toBe(base);
    expect(placeholderVersion('ztOS 2', ['C', 'Qt'])).not.toBe(base);
  });

  test('is a short url-safe token', () => {
    expect(placeholderVersion('A & <B>', ['C#'])).toMatch(/^[0-9a-z]{6,12}$/);
  });
});
