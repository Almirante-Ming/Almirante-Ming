import { readFileSync } from 'node:fs';
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { rawMarkdown } from '../../lib/agents';
import { validatePrivateBody } from '../../lib/schema';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCollection('projects')).map((entry) => ({ params: { slug: entry.id }, props: { entry } }));

export const GET: APIRoute = ({ props }) => {
  const { entry } = props;
  if (entry.data.visibility === 'private') {
    const problem = validatePrivateBody(entry.body ?? '');
    if (problem) throw new Error(`${entry.filePath}: ${problem}`);
  }
  const file = readFileSync(entry.filePath!, 'utf8');
  return new Response(rawMarkdown(entry.data, file), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
};
