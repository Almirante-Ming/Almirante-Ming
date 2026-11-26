import type { Project } from './schema';

export type Badge = { label: string; src: string; href?: string };

const SHIELDS = 'https://img.shields.io';

export function coverageColor(n: number): 'red' | 'yellow' | 'brightgreen' {
  if (n < 50) return 'red';
  if (n < 80) return 'yellow';
  return 'brightgreen';
}

/** Badges for a project page/card. Private projects never get any (they would expose the repo). */
export function buildBadges(p: Project): Badge[] {
  if (p.visibility === 'private' || !p.repo) return [];
  const repo = p.repo;
  const gh = `https://github.com/${repo}`;
  const badges: Badge[] = [
    { label: 'Linguagem principal', src: `${SHIELDS}/github/languages/top/${repo}`, href: gh },
    { label: 'Último commit', src: `${SHIELDS}/github/last-commit/${repo}`, href: `${gh}/commits` },
    { label: 'Stars', src: `${SHIELDS}/github/stars/${repo}`, href: `${gh}/stargazers` },
    { label: 'Licença', src: `${SHIELDS}/github/license/${repo}`, href: gh },
  ];
  if (p.coverage && 'codecov' in p.coverage) {
    badges.push({
      label: 'Cobertura',
      src: `https://codecov.io/gh/${repo}/branch/main/graph/badge.svg`,
      href: `https://codecov.io/gh/${repo}`,
    });
  } else if (p.coverage) {
    const n = p.coverage.value;
    badges.push({ label: 'Cobertura', src: `${SHIELDS}/badge/coverage-${n}%25-${coverageColor(n)}` });
  }
  return [...badges, ...(p.badges ?? [])];
}
