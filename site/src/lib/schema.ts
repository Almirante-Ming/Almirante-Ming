import { z } from 'astro/zod';

/** Schemes and the `www.` prefix, in any case. */
const SCHEME_PATTERN = /https?:\/\/|www\.|mailto:/i;
/**
 * Scheme-less domains (`orchid.app`, `loja.com.br`) and host/path pairs (`github.com/x`).
 * Lowercase TLDs only, so tech names like "ASP.NET" or "Node.js" are not mistaken for links.
 */
const DOMAIN_PATTERN =
  /\b[\w-]+\.(?:com|app|io|dev|net|org|br|me|xyz|site|tech|co|ai|gg|so|sh|cloud|page|ly|info|biz)\b|\b[\w-]+\.[a-z]{2,}\/[\w-]/;

/** True when the text looks like it contains a link. Used to keep private projects link-free. */
export const containsUrl = (text: string) => SCHEME_PATTERN.test(text) || DOMAIN_PATTERN.test(text);
export const PRIVATE_BODY_MAX = 400;

/** Fields a private project must never carry: they would point at the real repo or site. */
const PRIVATE_FORBIDDEN = ['repo', 'fork', 'coverage', 'links', 'badges'] as const;

const repoRef = z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'expected "owner/name"');

const badge = z.object({
  label: z.string().min(1),
  src: z.url(),
  href: z.url().optional(),
});

const coverage = z.union([
  z.object({ codecov: z.literal(true) }).strict(),
  z.object({ value: z.number().min(0).max(100) }).strict(),
]);

export function makeProjectSchema<I extends z.ZodType>(image: () => I) {
  return z
    .object({
      title: z.string().min(1),
      summary: z.string().min(1).max(160),
      visibility: z.enum(['public', 'private']).default('public'),
      repo: repoRef.optional(),
      fork: z.object({ upstream: repoRef }).optional(),
      status: z.enum(['active', 'maintained', 'wip', 'archived']),
      stack: z.array(z.string().min(1)).min(1),
      featured: z.boolean().default(false),
      order: z.number().default(100),
      cover: image().optional(),
      gallery: z.array(z.object({ src: image(), alt: z.string().min(1) })).optional(),
      coverage: coverage.optional(),
      links: z
        .object({
          demo: z.url().optional(),
          docs: z.url().optional(),
          related: z.array(z.string()).optional(),
        })
        .optional(),
      badges: z.array(badge).optional(),
    })
    .superRefine((p, ctx) => {
      if (p.visibility === 'public') {
        if (!p.repo) ctx.addIssue({ code: 'custom', path: ['repo'], message: 'public projects need "repo"' });
        return;
      }
      for (const key of PRIVATE_FORBIDDEN) {
        if (p[key] !== undefined) {
          ctx.addIssue({ code: 'custom', path: [key], message: `private projects must not set "${key}"` });
        }
      }
      const texts: [string, string][] = [
        ['title', p.title],
        ['summary', p.summary],
        ...p.stack.map((item, i): [string, string] => [`stack.${i}`, item]),
        ...(p.gallery ?? []).map((g, i): [string, string] => [`gallery.${i}.alt`, g.alt]),
      ];
      for (const [path, text] of texts) {
        if (containsUrl(text)) {
          ctx.addIssue({ code: 'custom', path: path.split('.'), message: 'private projects must not contain URLs' });
        }
      }
    });
}

export type Project = z.output<ReturnType<typeof makeProjectSchema>>;

/** Returns an error message when a private project's body breaks the rules, else null. */
export function validatePrivateBody(body: string): string | null {
  const text = body.trim();
  if (text.length > PRIVATE_BODY_MAX) return `private body must be at most ${PRIVATE_BODY_MAX} characters`;
  if (containsUrl(text)) return 'private body must not contain URLs';
  return null;
}

export const aboutSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  github: z.string().min(1),
  email: z.email().optional(),
  linkedin: z.url().optional(),
  stack: z.array(
    z.object({
      group: z.string().min(1),
      items: z.array(badge),
    }),
  ),
});

export type About = z.output<typeof aboutSchema>;
