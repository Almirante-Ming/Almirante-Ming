import { describe, expect, test } from 'vitest';
import { validatePrivateBody, aboutSchema } from '../../src/lib/schema';
import { schema, pub, priv } from './fixtures/projects';

const ok = (i: Record<string, unknown>) => schema.safeParse(i).success;

describe('project schema', () => {
  test('minimal public project passes with defaults', () => {
    const p = schema.parse(pub());
    expect(p.visibility).toBe('public');
    expect(p.featured).toBe(false);
    expect(p.order).toBe(100);
  });

  test('minimal private project passes', () => {
    expect(ok(priv())).toBe(true);
  });

  test.each([
    ['missing repo', { repo: undefined }],
    ['repo without slash', { repo: 'no-slash' }],
    ['unknown status', { status: 'done' }],
    ['empty stack', { stack: [] }],
    ['summary over 160 chars', { summary: 'x'.repeat(161) }],
    ['coverage above 100', { coverage: { value: 101 } }],
    ['coverage below 0', { coverage: { value: -1 } }],
  ])('public project rejects %s', (_name, o) => {
    expect(ok(pub(o))).toBe(false);
  });

  test('public project accepts both coverage forms', () => {
    expect(ok(pub({ coverage: { codecov: true } }))).toBe(true);
    expect(ok(pub({ coverage: { value: 82 } }))).toBe(true);
  });

  test.each([
    ['repo', 'Almirante-Ming/orchid'],
    ['fork', { upstream: 'someone/orchid' }],
    ['coverage', { value: 50 }],
    ['links', { related: [] }],
    ['badges', [{ label: 'CI', src: 'https://x.io/b.svg' }]],
  ])('private project rejects %s', (key, value) => {
    expect(ok(priv({ [key]: value }))).toBe(false);
  });

  test.each([
    ['summary', { summary: 'veja https://x.com' }],
    ['title', { title: 'www.x.com' }],
    ['gallery alt', { gallery: [{ src: 'a.png', alt: 'http://x' }] }],
    ['summary (bare domain)', { summary: 'Disponível em orchid.app' }],
    ['summary (repo path without scheme)', { summary: 'github.com/Almirante-Ming/orchid' }],
    ['summary (mailto)', { summary: 'fale em mailto:a@b' }],
    ['summary (.com.br domain)', { summary: 'site loja.com.br' }],
    ['stack item', { stack: ['https://orchid.app'] }],
    ['stack item (bare domain)', { stack: ['orchid.dev'] }],
  ])('private project rejects URL in %s', (_name, o) => {
    expect(ok(priv(o))).toBe(false);
  });
});

describe('validatePrivateBody', () => {
  test('empty body is fine', () => expect(validatePrivateBody('')).toBeNull());
  test('short plain paragraph is fine', () => expect(validatePrivateBody('Uma ideia.')).toBeNull());
  test('rejects body over 400 chars', () => expect(validatePrivateBody('x'.repeat(401))).toMatch(/400/));
  test('rejects URL in body', () => expect(validatePrivateBody('ver https://a.b')).toMatch(/URL/));
  test('rejects www in body', () => expect(validatePrivateBody('ver www.a.b')).toMatch(/URL/));
  test('rejects bare domain in body', () => expect(validatePrivateBody('em orchid.app')).toMatch(/URL/));
  test('keeps tech names that contain dots', () => {
    expect(validatePrivateBody('Feito com Node.js, Vue.js e ASP.NET.')).toBeNull();
  });
});

describe('about schema', () => {
  test('accepts name, role, github and stack groups', () => {
    const r = aboutSchema.safeParse({
      name: 'A',
      role: 'Dev',
      github: 'Almirante-Ming',
      stack: [{ group: 'DB', items: [{ label: 'Redis', src: 'https://img.shields.io/badge/Redis-red' }] }],
    });
    expect(r.success).toBe(true);
  });
  test('rejects missing github', () => {
    expect(aboutSchema.safeParse({ name: 'A', role: 'Dev', stack: [] }).success).toBe(false);
  });
});

describe('private projects keep common stack names', () => {
  test.each([['Node.js'], ['Vue.js'], ['ASP.NET'], ['C#']])('%s is allowed', (name) => {
    expect(ok(priv({ stack: [name], summary: `App em ${name}.` }))).toBe(true);
  });
});
