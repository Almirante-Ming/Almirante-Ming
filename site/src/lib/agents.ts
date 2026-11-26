import type { Project } from './schema';

export const SITE_URL = 'https://almirante-ming.github.io/Almirante-Ming/';

export type Entry = { slug: string; data: Project };

export function projectUrl(slug: string, kind: 'html' | 'md'): string {
  return kind === 'html' ? `${SITE_URL}projects/${slug}/` : `${SITE_URL}projects/${slug}.md`;
}

/** Display order everywhere on the site: `order` ascending, then title. */
export function compareEntries(a: Entry, b: Entry): number {
  return a.data.order - b.data.order || a.data.title.localeCompare(b.data.title, 'pt-BR');
}

const q = (s: string) => JSON.stringify(s);

/**
 * The markdown served at /projects/<slug>.md.
 * Public: the original file. Private: a reconstruction with only what the page already shows.
 */
export function rawMarkdown(p: Project, rawFile: string): string {
  if (p.visibility === 'public') return rawFile;
  return [
    '---',
    `title: ${q(p.title)}`,
    `summary: ${q(p.summary)}`,
    'visibility: private',
    `status: ${p.status}`,
    `stack: [${p.stack.map(q).join(', ')}]`,
    '---',
    '',
  ].join('\n');
}

export function llmsTxt(about: { name: string; role: string }, entries: Entry[]): string {
  const items = [...entries].sort(compareEntries).map(({ slug, data }) => {
    const flag = data.visibility === 'private' ? ' (privado)' : '';
    return `- [${data.title}](${projectUrl(slug, 'md')}): ${data.summary}${flag}`;
  });
  return [
    `# ${about.name}`,
    '',
    `> ${about.role}`,
    '',
    `Portfólio de projetos. Cada link abaixo aponta para o markdown cru do projeto; a página HTML fica em ${SITE_URL}projects/<slug>/.`,
    '',
    '## Projetos',
    '',
    ...items,
    '',
  ].join('\n');
}
