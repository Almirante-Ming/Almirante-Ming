import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { existsDist, projectEntries, readDist, SITE_ROOT } from './helpers';

const home = readDist('index.html');
const cards = [...home.matchAll(/<article class="project-card"[^>]*>/g)].map((m) => m[0]);

describe('home page', () => {
  test('lists every project once in the parts list', () => {
    expect(cards).toHaveLength(projectEntries.length);
  });

  test('every card stack key has a filter chip', () => {
    const chips = new Set([...home.matchAll(/data-stack-filter="([^"]+)"/g)].map((m) => m[1]));
    for (const card of cards) {
      const keys = card.match(/data-stack="([^"]*)"/)![1].split(' ');
      for (const k of keys) expect(chips.has(k), `missing chip for ${k}`).toBe(true);
    }
  });

  test('CV link exists exactly when the PDF was copied', () => {
    const hasPdf = existsSync(join(SITE_ROOT, 'public/cv.pdf'));
    expect(home.includes('href="/Almirante-Ming/cv.pdf"')).toBe(hasPdf);
    if (hasPdf) expect(existsDist('cv.pdf')).toBe(true);
  });

  test('featured section is present exactly when a project is featured', () => {
    const anyFeatured = projectEntries.some((e) => e.data.featured === true);
    expect(home.includes('id="destaques"')).toBe(anyFeatured);
  });

  test('private status pill appears once per private project', () => {
    const privates = projectEntries.filter((e) => e.data.visibility === 'private').length;
    expect(home.split('Em desenvolvimento · privado').length - 1).toBeGreaterThanOrEqual(privates);
  });
});

describe('home without featured projects', () => {
  test('omits the featured section entirely', () => {
    // Sibling of src/content/projects so relative image paths (../../assets/...) still resolve.
    const tmp = join(SITE_ROOT, 'src/content/.nofeat-projects');
    const out = join(SITE_ROOT, 'dist-nofeat');
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const src = join(SITE_ROOT, 'src/content/projects');
    for (const f of readdirSync(src).filter((f) => f.endsWith('.md'))) {
      writeFileSync(join(tmp, f), readFileSync(join(src, f), 'utf8').replace(/^featured: true$/m, 'featured: false'));
    }
    try {
      execFileSync('npx', ['astro', 'build', '--outDir', out], {
        cwd: SITE_ROOT,
        env: { ...process.env, PORTFOLIO_CONTENT_DIR: tmp },
        stdio: 'pipe',
      });
      const html = readFileSync(join(out, 'index.html'), 'utf8');
      expect(html).not.toContain('id="destaques"');
      expect(html).toContain('class="project-card"');
    } finally {
      rmSync(tmp, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  });
});

describe('placeholder cover URLs', () => {
  test('carry a version so a stack change busts the browser cache', () => {
    const srcs = [...home.matchAll(/src="([^"]*cover\.svg[^"]*)"/g)].map((m) => m[1]);
    expect(srcs.length).toBeGreaterThan(0);
    for (const s of srcs) expect(s).toMatch(/cover\.svg\?v=[0-9a-z]+$/);
  });
});
