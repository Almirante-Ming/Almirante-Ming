import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { llmsTxt } from '../lib/agents';

export const GET: APIRoute = async () => {
  const [about] = await getCollection('about');
  const projects = (await getCollection('projects')).map((e) => ({ slug: e.id, data: e.data }));
  return new Response(llmsTxt(about.data, projects), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
