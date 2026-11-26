import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { aboutSchema, makeProjectSchema } from './lib/schema';

const projectsDir = process.env.PORTFOLIO_CONTENT_DIR ?? './src/content/projects';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: projectsDir }),
  schema: ({ image }) => makeProjectSchema(image),
});

const about = defineCollection({
  loader: glob({ pattern: 'about.md', base: './src/content' }),
  schema: aboutSchema,
});

export const collections = { projects, about };
