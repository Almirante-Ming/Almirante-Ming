import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { placeholderSvg } from '../../../lib/placeholder';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getCollection('projects'))
    .filter((e) => !e.data.cover)
    .map((e) => ({ params: { slug: e.id }, props: { title: e.data.title, stack: e.data.stack } }));

export const GET: APIRoute = ({ props }) =>
  new Response(placeholderSvg(props.title, props.stack), { headers: { 'Content-Type': 'image/svg+xml' } });
