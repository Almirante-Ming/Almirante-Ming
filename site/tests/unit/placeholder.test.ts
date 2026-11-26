import { expect, test } from 'vitest';
import { placeholderSvg } from '../../src/lib/placeholder';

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
