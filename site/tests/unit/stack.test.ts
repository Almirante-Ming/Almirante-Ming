import { expect, test } from 'vitest';
import { stackKey } from '../../src/lib/stack';

test.each([
  ['C#', 'csharp'],
  ['React Native', 'react-native'],
  ['Node.js', 'nodejs'],
  ['  Python ', 'python'],
  ['C++', 'cpp'],
  ['F#', 'fsharp'],
])('stackKey(%j) → %s', (input, key) => expect(stackKey(input)).toBe(key));

test('distinct names do not collide', () => {
  const names = ['C', 'C#', 'C++', 'Go', 'TypeScript', 'React', 'React Native'];
  expect(new Set(names.map(stackKey)).size).toBe(names.length);
});

test('result is safe inside a space-separated data attribute', () => {
  expect(stackKey('Vue / Nuxt  3')).toMatch(/^[a-z0-9-]+$/);
});
