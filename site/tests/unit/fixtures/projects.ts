import { z } from 'astro/zod';
import { makeProjectSchema, type Project } from '../../../src/lib/schema';

export const schema = makeProjectSchema(() => z.string());

export const pub = (o: Record<string, unknown> = {}) => ({
  title: 'X',
  summary: 'Um projeto.',
  repo: 'Almirante-Ming/x',
  status: 'active',
  stack: ['Python'],
  ...o,
});

export const priv = (o: Record<string, unknown> = {}) => ({
  title: 'Segredo',
  summary: 'Projeto em desenvolvimento.',
  visibility: 'private',
  status: 'wip',
  stack: ['Kotlin'],
  ...o,
});

export const parse = (input: Record<string, unknown>): Project => schema.parse(input);
