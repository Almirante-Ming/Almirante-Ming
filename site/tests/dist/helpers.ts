import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import matter from 'gray-matter';

export const SITE_ROOT = join(__dirname, '../..');
export const DIST = join(SITE_ROOT, 'dist');
export const BASE = '/Almirante-Ming/';
const PROJECTS = join(SITE_ROOT, 'src/content/projects');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Paths relative to `root` (default dist/) whose name ends with `ext`. */
export function distFiles(ext: string, root = DIST): string[] {
  return walk(root)
    .map((p) => relative(root, p))
    .filter((p) => p.endsWith(ext));
}

export function readDist(path: string, root = DIST): string {
  return readFileSync(join(root, path), 'utf8');
}

export const existsDist = (path: string, root = DIST) => existsSync(join(root, path));

export const projectEntries = readdirSync(PROJECTS)
  .filter((f) => f.endsWith('.md'))
  .map((f) => ({ slug: f.replace(/\.md$/, ''), ...matter(readFileSync(join(PROJECTS, f), 'utf8')) }));

export const PRIVATE_SLUGS = projectEntries.filter((e) => e.data.visibility === 'private').map((e) => e.slug);

/** Every href/src attribute value in an HTML string. */
export const attrUrls = (html: string) => [...html.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
