# Portfolio Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A portfolio site in Astro, built from `.md` files, published at `https://almirante-ming.github.io/Almirante-Ming/`, with real badges, private projects shown without leaking anything, and agent-facing endpoints (`AGENTS.md`, `/llms.txt`, raw `.md` per project).

**Architecture:** All site code lives in `site/`. The logic lives in pure, unit-tested functions in `site/src/lib/`: schema, badges, sanitization, llms.txt, placeholder, stack key. Astro pages and components only compose those functions. A second test suite runs against `dist/` after the build and checks for leaks and broken links. A GitHub Actions workflow runs check → unit tests → build → dist tests, then deploys to Pages.

**Tech Stack:** Astro 7.x (Content Collections + `glob` loader), TypeScript, zod (as exported by Astro), Vitest + `@vitest/coverage-v8`, Node LTS, GitHub Actions (`actions/upload-pages-artifact`, `actions/deploy-pages`).

**Spec:** `docs/superpowers/specs/2026-11-26-portfolio-site-design.md`

## Global Constraints

- `astro.config.mjs`: `site: 'https://almirante-ming.github.io'`, `base: '/Almirante-Ming/'`.
- Site language: PT-BR, technical terms in English.
- Private projects: no `repo`, `fork`, `coverage`, `links`, `badges`; no URL (`https?://` or `www.`) anywhere in their content; body ≤ 400 characters.
- Public projects: `repo` required, format `owner/name`.
- `status` ∈ `active | maintained | wip | archived`. `order` defaults to `100`. `featured` defaults to `false`. `visibility` defaults to `public`. `summary` ≤ 160 characters.
- Coverage colors: `<50` red, `<80` yellow, otherwise brightgreen.
- Vitest coverage (v8) on `src/lib/**`, threshold 90% (lines, functions, branches, statements).
- No CSS framework. Dark theme by default; `localStorage` access always inside try/catch.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work on the `portfolio-site` branch.
- Text for private projects comes **only** from the GitHub description and primary language (`gh repo list`). Never read a private repo's README or code to write content.

## Review Focus

1. **URL in a private project outside the body.** A URL in `summary`, `title` or `gallery[].alt` must also fail validation. The test goes in Task 2.
2. **Stack names with special characters** ("C#", "React Native", "Node.js"). The filter must match the chip to the card via a normalized key. The test goes in Task 3 (`stackKey`).
3. **Title with `&`, `<` or `"` in the SVG placeholder.** Must be XML-escaped, or the SVG breaks. The test goes in Task 3.
4. **No `featured` project.** The "Destaques" section must not render at all, with no empty heading. Checked in Task 6 (`dist/home.test.ts`).
5. **Absolute URLs in `llms.txt` without the base.** Every link must start with `https://almirante-ming.github.io/Almirante-Ming/`. The test goes in Task 4.

---

### Task 1: Scaffold `site/` (Astro + Vitest + CV)

**Files:**
- Create: `site/package.json`, `site/astro.config.mjs`, `site/tsconfig.json`, `site/vitest.config.ts`, `site/vitest.dist.config.ts`, `site/scripts/copy-cv.mjs`, `site/src/pages/index.astro` (temporary stub), `site/.gitignore`
- Test: `site/tests/unit/smoke.test.ts` (deleted in Task 2)

**Interfaces:**
- Produces npm scripts:
  - `dev`
  - `prebuild` (`node scripts/copy-cv.mjs`)
  - `build`
  - `check` (`astro check`)
  - `test` (= `test:unit && build && test:dist`)
  - `test:unit` (`vitest run --config vitest.config.ts`)
  - `test:dist` (`vitest run --config vitest.dist.config.ts`)
- `copy-cv.mjs` copies the most recently modified `*.pdf` in `../curriculum/` to `public/cv.pdf`. If there is none, it removes any stale `public/cv.pdf` and exits 0.

- [ ] **Step 1:** Scaffold with `npm create astro@latest site -- --template minimal --typescript strict --no-git --install`. Then add `vitest @vitest/coverage-v8 @astrojs/check typescript` as dev dependencies.
- [ ] **Step 2:** Set `site` and `base` in `astro.config.mjs` as in Global Constraints. In `vitest.config.ts`: `include: ['tests/unit/**/*.test.ts']` and coverage `provider: 'v8'`, `include: ['src/lib/**']`, thresholds at 90. In `vitest.dist.config.ts`: `include: ['tests/dist/**/*.test.ts']`. Add `dist/`, `node_modules/`, `public/cv.pdf` and `.astro/` to `site/.gitignore`.
- [ ] **Step 3:** Write `copy-cv.mjs` and the `tests/unit/smoke.test.ts` (`expect(1).toBe(1)`).
- [ ] **Step 4:** Run `cd site && npm run test:unit && npm run build && ls dist/index.html public/cv.pdf`. Expected: test passes, both files exist.
- [ ] **Step 5:** Commit: `feat(site): scaffold Astro portfolio site`.

---

### Task 2: Project and about schema

**Files:**
- Create: `site/src/lib/schema.ts`, `site/src/content.config.ts`
- Test: `site/tests/unit/schema.test.ts`
- Delete: `site/tests/unit/smoke.test.ts`

**Interfaces:**
- Produces:
  - `makeProjectSchema(image: () => ZodTypeAny): ZodEffects<...>`. Takes Astro's `image` helper; tests pass `() => z.string()`.
  - `type Project = z.infer<ReturnType<typeof makeProjectSchema>>`.
  - `aboutSchema`, with fields per spec §4.2.
  - `URL_PATTERN = /https?:\/\/|www\./i`.
  - `PRIVATE_BODY_MAX = 400`.
  - `validatePrivateBody(body: string): string | null` returns an error message or null.
- `content.config.ts` defines the collections `projects` (`glob({ pattern: '*.md', base: './src/content/projects' })`) and `about` (`glob` of `about.md`), using the schemas above. The private-body check cannot run in zod (the schema does not see the body), so it runs in Task 5's content test and in Task 7's endpoint.

- [ ] **Step 1: Write the failing tests** in `schema.test.ts`. Build fixtures with a helper `pub(overrides)` (a minimal valid public project: `title`, `summary`, `repo: 'Almirante-Ming/x'`, `status: 'active'`, `stack: ['Python']`) and `priv(overrides)` (`visibility: 'private'`, no `repo`). Cases:
  - `pub()` passes, with defaults `visibility='public'`, `featured=false`, `order=100`.
  - `priv()` passes.
  - Fails: `pub({ repo: undefined })`, `pub({ repo: 'no-slash' })`, `pub({ status: 'done' })`, `pub({ stack: [] })`, `pub({ summary: 'x'.repeat(161) })`, `pub({ coverage: { value: 101 } })`, `pub({ coverage: { value: -1 } })`.
  - For each key in `['repo','fork','coverage','links','badges']`, `priv({ [key]: validValue })` fails.
  - Review Focus #1: `priv({ summary: 'veja https://x.com' })`, `priv({ title: 'www.x.com' })`, `priv({ gallery: [{ src: 'a.png', alt: 'http://x' }] })` all fail.
  - `validatePrivateBody('')` → null; `validatePrivateBody('x'.repeat(401))` → message; `validatePrivateBody('ver https://a.b')` → message.
- [ ] **Step 2:** Run `npm run test:unit -- schema`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `schema.ts`. Use a `z.object` with the spec §4.1 fields and `.superRefine` for the private/public rules. Coverage is `z.union([z.object({ codecov: z.literal(true) }), z.object({ value: z.number().min(0).max(100) })])`. Then write `content.config.ts`.
- [ ] **Step 4:** Run `npm run test:unit -- schema`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(site): project/about content schema with private-project rules`.

---

### Task 3: Badges, stack key and placeholder

**Files:**
- Create: `site/src/lib/badges.ts`, `site/src/lib/stack.ts`, `site/src/lib/placeholder.ts`
- Test: `site/tests/unit/badges.test.ts`, `site/tests/unit/stack.test.ts`, `site/tests/unit/placeholder.test.ts`

**Interfaces:**
- Consumes: `Project` (Task 2).
- Produces:
  - `type Badge = { label: string; src: string; href?: string }`.
  - `buildBadges(p: Project): Badge[]`.
  - `coverageColor(n: number): 'red' | 'yellow' | 'brightgreen'`.
  - `stackKey(name: string): string`.
  - `placeholderSvg(title: string, stack: string[]): string`.

- [ ] **Step 1: Write the failing tests.**
  - `buildBadges(pub())` returns exactly 4 badges, with `src` equal to `https://img.shields.io/github/languages/top/Almirante-Ming/x`, `.../last-commit/...`, `.../stars/...` and `.../license/...`.
  - With `coverage: { codecov: true }`: a 5th badge with `src` `https://codecov.io/gh/Almirante-Ming/x/branch/main/graph/badge.svg` and `href` `https://codecov.io/gh/Almirante-Ming/x`.
  - With `coverage: { value: 82 }`: `src` `https://img.shields.io/badge/coverage-82%25-brightgreen`.
  - Extra `badges` come last, in their original order.
  - `buildBadges(priv())` → `[]`.
  - `coverageColor`: 49 → red, 50 → yellow, 79 → yellow, 80 → brightgreen.
  - `stackKey` (Review Focus #2): `'C#'` → `'csharp'`, `'React Native'` → `'react-native'`, `'Node.js'` → `'nodejs'`, `'  Python '` → `'python'`. Different inputs must not collide (`stackKey('C')` ≠ `stackKey('C#')`, `stackKey('C++')` → `'cpp'`).
  - `placeholderSvg('A & <B> "C"', ['Go'])` starts with `<svg`, contains `A &amp; &lt;B&gt; &quot;C&quot;` (Review Focus #3), contains `Go`, contains no raw `<B>`, and has no unescaped `&` (assert no match for `/&(?!amp;|lt;|gt;|quot;|#39;)/`).
- [ ] **Step 2:** Run `npm run test:unit -- badges stack placeholder`. Expected: FAIL.
- [ ] **Step 3:** Implement the functions. `stackKey`: trim, lowercase, `#`→`sharp`, `+`→`p`, remove `.`, spaces and other characters → `-`, collapse repeated `-`. `placeholderSvg`: a 1200×630 SVG with the theme's dark background, the title and the stack joined with ` · `.
- [ ] **Step 4:** Run `npm run test:unit -- --coverage`. Expected: PASS, coverage ≥ 90%.
- [ ] **Step 5:** Commit: `feat(site): badge builder, stack key and cover placeholder`.

---

### Task 4: Sanitized raw markdown and llms.txt

**Files:**
- Create: `site/src/lib/agents.ts`
- Test: `site/tests/unit/agents.test.ts`

**Interfaces:**
- Consumes: `Project` (Task 2).
- Produces:
  - `SITE_URL = 'https://almirante-ming.github.io/Almirante-Ming/'`.
  - `projectUrl(slug: string, kind: 'html' | 'md'): string` → `${SITE_URL}projects/${slug}/` or `${SITE_URL}projects/${slug}.md`.
  - `rawMarkdown(p: Project, rawFile: string): string`. Public: returns `rawFile` unchanged. Private: returns a reconstruction with frontmatter containing only `title`, `summary`, `stack`, `status`, `visibility: private`, and an empty body.
  - `llmsTxt(about: { name: string; role: string }, entries: { slug: string; data: Project }[]): string`.

- [ ] **Step 1: Write the failing tests.**
  - `rawMarkdown(pub(), 'X')` → `'X'`.
  - `rawMarkdown(priv({ stack: ['Kotlin'] }), '---\nsecret: y\n---\ncorpo')` contains `title:`, `summary:`, `Kotlin`, `status:`, and does **not** contain `secret` or `corpo`.
  - `llmsTxt` starts with `# {name}`, followed by a `> {role}` line. It has one `- [title](url): summary` line per entry, ordered by `order` then `title`. Private entries end with ` (privado)`.
  - Review Focus #5: every `](` link in `llmsTxt` output starts with `https://almirante-ming.github.io/Almirante-Ming/projects/` and ends with `.md)`.
- [ ] **Step 2:** Run `npm run test:unit -- agents`. Expected: FAIL.
- [ ] **Step 3:** Implement `agents.ts`. Write the reconstructed frontmatter by hand (quote strings with `JSON.stringify`). Do not add a YAML dependency.
- [ ] **Step 4:** Run `npm run test:unit -- agents`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(site): raw markdown sanitizer and llms.txt builder`.

---

### Task 5: Initial content

**Files:**
- Create: `site/src/content/about.md`; `site/src/content/projects/{rose,tinto,django-agnostic-db-manager,prosecco,lychee,pega-voo,capybank,b3-decompiled,qbitswarm,ztos,takedawn,orchid,wistoria,loudiction}.md`; `site/src/content/projects/_templates/{public,private}.md.txt` (`.txt` so the glob does not load them)
- Test: `site/tests/unit/content.test.ts`

**Interfaces:**
- Consumes: `makeProjectSchema`, `aboutSchema`, `validatePrivateBody` (Task 2).

- [ ] **Step 1: Write the failing test** `content.test.ts`. It reads `src/content/projects/*.md` with `fs` and a minimal frontmatter parser (use `gray-matter` as a dev dependency). Assertions:
  - The set of slugs is exactly the 14 above.
  - Every slug matches `/^[a-z0-9]+(-[a-z0-9]+)*$/`.
  - Each file passes `makeProjectSchema(() => z.string())`. Image paths are checked by the Astro build.
  - For privates, `validatePrivateBody(body) === null`.
  - Every `links.related` points to an existing slug.
  - `about.md` passes `aboutSchema`.
- [ ] **Step 2:** Run `npm run test:unit -- content`. Expected: FAIL (files are missing).
- [ ] **Step 3: Write `about.md`.** Name, role and bio come from the root `README.md`. The `stack` groups (Systems, Programming Languages, Frameworks, Database, Others) reuse the README's badge URLs exactly. `github: Almirante-Ming`. Leave email and linkedin empty.
- [ ] **Step 4: Write the public projects.** For each repo:
  - Run `gh repo view Almirante-Ming/<repo> --json description,primaryLanguage,licenseInfo,homepageUrl` and `gh api repos/Almirante-Ming/<repo>/readme --jq .content | base64 -d`.
  - Write a `summary` (≤ 160 characters, PT-BR) and a body of 1–3 short paragraphs in PT-BR: what it does, stack, how to run it if the README says.
  - `featured`: rose, tinto, django-agnostic-db-manager, ztos. `related`: rose↔tinto.
  - ztos and takedawn: get the `fork.upstream` from `gh repo view --json parent`. The body describes the fork's own contributions as listed in `git log` of the user's commits there. If unclear, write only "Fork com contribuições" plus the description.
  - Use `status: active` for repos updated in 2026, otherwise `maintained`.
  - Leave out `coverage` (no repo has Codecov yet).
- [ ] **Step 5: Write the private projects.** Only `title`, `summary`, `visibility: private`, `status: wip` and `stack: [primary language]`.
  - wistoria: summary from its GitHub description ("Relatórios para departamentos de educação"), stack `[Python]`.
  - loudiction: `"Projeto em desenvolvimento."`, stack `[Kotlin]`.
  - orchid: `"Projeto em desenvolvimento."`, stack `[Shell]`.
  - Empty body. Do not open these repos.
- [ ] **Step 6: Write the templates.** One public and one private, every field with a comment.
- [ ] **Step 7:** Run `npm run test:unit -- content`. Expected: PASS.
- [ ] **Step 8:** Commit: `feat(site): initial project and about content`.

---

### Task 6: Layout, components and HTML pages

**Files:**
- Create: `site/src/styles/tokens.css`, `site/src/styles/global.css`, `site/src/layouts/Base.astro`, `site/src/components/{Badge,BadgeRow,ProjectCard,Gallery,StackFilter,ThemeToggle,StatusPill}.astro`
- Modify: `site/src/pages/index.astro` (replace the stub)
- Create: `site/src/pages/projects/[slug].astro`, `site/src/pages/projects/[slug]/cover.svg.ts` (serves `placeholderSvg` for projects without a `cover`)
- Test: `site/tests/dist/home.test.ts`, `site/tests/dist/links.test.ts`, `site/tests/dist/helpers.ts`

**Interfaces:**
- Consumes: `buildBadges`, `stackKey`, `placeholderSvg` (Task 3); collections `projects` and `about` (Tasks 2/5).
- Produces:
  - `tests/dist/helpers.ts`: `distFiles(glob: string): string[]`, `readDist(path: string): string`, `PRIVATE_SLUGS: string[]` (read from the frontmatter in `src/content/projects`).
  - DOM contract the dist tests depend on: card = `<article class="project-card" data-slug data-stack="k1 k2">`; chip = `<button data-stack-filter="k">`; "Destaques" section = `<section id="destaques">`; private pill = `.status-pill.private` with the text `Em desenvolvimento · privado`.

- [ ] **Step 1: Write the failing dist tests.**
  - `home.test.ts`:
    - `dist/index.html` has 14 `.project-card` elements.
    - Every `data-stack` key belongs to the set of chips.
    - It contains `href="/Almirante-Ming/cv.pdf"` only if `public/cv.pdf` exists.
    - Review Focus #4: build a temporary copy of the content with every `featured: false` set (script: set env `PORTFOLIO_CONTENT_DIR` to a fixture dir, read in `content.config.ts` with the default `./src/content/projects`), run `astro build --outDir dist-nofeat`, and confirm that `dist-nofeat/index.html` does not contain `id="destaques"`.
  - `links.test.ts`: for every `dist/**/*.html`, every `href`/`src` that starts with `/` begins with `/Almirante-Ming/` and resolves (with the base removed) to a file in `dist/`. A path ending in `/` resolves to `index.html`.
- [ ] **Step 2:** Run `npm run build && npm run test:dist`. Expected: FAIL.
- [ ] **Step 3: Implement the layout and components.**
  - All internal URLs use `import.meta.env.BASE_URL`.
  - `ThemeToggle`: an inline script in `<head>` applies `data-theme` before paint, with `localStorage` inside try/catch.
  - `StackFilter`: inline JS toggles `hidden` on `.project-card`. Without JS, everything stays visible.
  - `Gallery`: each image is an `<a href>` to the full-size image, intercepted by JS to open a `<dialog>`.
  - Images go through `astro:assets` `<Image>`.
- [ ] **Step 4: Implement the pages.**
  - `index.astro`: hero, stack band, `#destaques` (only if there is at least one featured project) and the grid.
  - `[slug].astro`: follow spec §6. Private projects show no repo link, no badges and no related projects.
  - Cards without a `cover` use `${BASE_URL}projects/${slug}/cover.svg`.
- [ ] **Step 5:** Run `npm run check && npm run build && npm run test:dist`. Expected: 0 errors, PASS.
- [ ] **Step 6:** Visual check: run `npm run preview` and open `/Almirante-Ming/` and one public plus one private project page, at 1280px and 375px, in dark and light themes. Expected: no horizontal scroll, readable badges, the filter works.
- [ ] **Step 7:** Commit: `feat(site): layout, components, home and project pages`.

---

### Task 7: Agent endpoints and leak tests

**Files:**
- Create: `site/src/pages/projects/[slug].md.ts`, `site/src/pages/llms.txt.ts`, `site/AGENTS.md`
- Test: `site/tests/dist/leak.test.ts`, `site/tests/dist/agents.test.ts`

**Interfaces:**
- Consumes: `rawMarkdown`, `llmsTxt`, `validatePrivateBody` (Tasks 2, 4); `PRIVATE_SLUGS`, `readDist` (Task 6).

- [ ] **Step 1: Write the failing tests.**
  - `agents.test.ts`:
    - `dist/llms.txt` exists and has 14 entry lines.
    - `dist/projects/rose.md` is identical to `src/content/projects/rose.md`.
    - `dist/projects/orchid.md` has no lines besides the allowed frontmatter.
  - `leak.test.ts`: for each private slug `s`, in `dist/index.html`, `dist/projects/s/index.html`, `dist/projects/s.md` and `dist/llms.txt`, assert there is no `github.com/Almirante-Ming/${s}` (case-insensitive), no `codecov.io/gh/Almirante-Ming/${s}`, and no `img.shields.io/github/[^"]*/Almirante-Ming/${s}`. In the private project page, assert there is no `<a href="http` inside `main`.
- [ ] **Step 2:** Run `npm run build && npm run test:dist`. Expected: FAIL.
- [ ] **Step 3: Implement the endpoints.**
  - `[slug].md.ts`: `getStaticPaths` over `projects`. Read the file from `entry.filePath` with `fs` and return `rawMarkdown(...)` with `Content-Type: text/markdown; charset=utf-8`. If `validatePrivateBody` returns an error for a private entry, throw so the build fails.
  - `llms.txt.ts`: return `llmsTxt(...)` as `text/plain`.
- [ ] **Step 4: Write `AGENTS.md`** following spec §7. Point to the templates from Task 5. Include the "never" rule for privates in bold at the top. Add a header link in `index.astro` to `llms.txt`.
- [ ] **Step 5:** Run `npm test`. Expected: all suites PASS.
- [ ] **Step 6:** Commit: `feat(site): agent endpoints (raw md, llms.txt), AGENTS.md and leak tests`.

---

### Task 8: CI/CD, README and Pages setup

**Files:**
- Create: `.github/workflows/pages.yml`
- Modify: `README.md` (top: portfolio link and workflow badge)

- [ ] **Step 1: Write `pages.yml`** following spec §8.
  - `defaults.run.working-directory: site`.
  - `actions/setup-node` with `node-version: lts/*` and npm cache on `site/package-lock.json`.
  - Job steps: `npm ci`, `npm run check`, `npm run test:unit -- --coverage`, `npm run build`, `npm run test:dist`, `actions/upload-pages-artifact` with `path: site/dist`.
  - The `deploy` job has `if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'`, `environment: github-pages`, and uses `actions/deploy-pages`.
  - Add `pull_request` (paths `site/**`) to the triggers.
  - `concurrency: { group: pages, cancel-in-progress: false }`.
- [ ] **Step 2:** Validate locally with `npx --yes actionlint .github/workflows/pages.yml`, or with Docker's `rhysd/actionlint` if npx fails. Expected: no errors.
- [ ] **Step 3: Update `README.md`.** Add the line `**Portfólio:** https://almirante-ming.github.io/Almirante-Ming/` and the badge `[![Pages](https://github.com/Almirante-Ming/Almirante-Ming/actions/workflows/pages.yml/badge.svg)](https://github.com/Almirante-Ming/Almirante-Ming/actions/workflows/pages.yml)`.
- [ ] **Step 4:** Commit: `ci: build, test and deploy portfolio to GitHub Pages`.
- [ ] **Step 5 (needs the user's confirmation):** Ask the user before running each of these:
  - Enable Pages: `gh api -X POST repos/Almirante-Ming/Almirante-Ming/pages -f build_type=workflow`, or `-X PUT` if it already exists.
  - Push the branch and open the PR.
  After the merge, confirm that the workflow on `main` went green and that `curl -sI https://almirante-ming.github.io/Almirante-Ming/` returns 200.
