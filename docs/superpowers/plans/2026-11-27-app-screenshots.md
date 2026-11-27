# App Screenshots Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (the user chose native execution). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Run prosecco, loudiction and wistoria in throwaway containers, capture screenshots into the portfolio, document CLI usage for lychee/db-portability, and update each app's README with its setup. Leave no Docker leftovers.

**Architecture:**
- `tools/screenshots/run.sh <app>` owns the whole lifecycle: clone, build/up, health wait, seed, Playwright capture, then cleanup in a `trap EXIT`.
- Per-app bits live in `tools/screenshots/apps/<app>/`: Dockerfile or compose override, `seed.sh`, `shots.json`.
- The capture runs in `mcr.microsoft.com/playwright` on the app's network.

**Spec:** `docs/superpowers/specs/2026-11-27-app-screenshots-design.md`

## Global Constraints

- Every container, network and volume created gets the label `portfolio-shots=1`, or uses the project name `shots-<app>`.
- Cleanup removes containers, networks, volumes, built images, and base images absent from the pre-run `docker image ls`.
- Images go to `site/src/assets/projects/<slug>/` with neutral names: `cover.png`, `1.png`, `2.png`…
- Private projects (wistoria, loudiction): manually review each image; drop any image showing a URL, domain, e-mail, token or realistic data.
- Fake data only. App README changes go on a `docs/setup` branch in each app repo, committed but **not pushed** without the user's confirmation.

## Review Focus

1. **Capture fails mid-run:** cleanup must still run. Pinned by Task 1's failing-app check.
2. **Pre-existing images the user already had** (e.g. `postgres:16-alpine`) must survive cleanup. Pinned by Task 1's baseline check.
3. **Headless screenshot taken before the SPA rendered** gives a blank image. `capture.mjs` waits for a selector per shot, and the size check rejects PNGs under 15 KB.
4. **Viewport mismatch on the prosecco display screen.** Its shot is 1920×1080.
5. **Site build with real PNGs:** `npm test` must stay green (image paths resolve, leak tests pass).

---

### Task 1: Pipeline (`run.sh`, `capture.mjs`, `verify-clean.sh`)

**Files:** `tools/screenshots/{run.sh,verify-clean.sh,README.md}`, `tools/screenshots/capture/capture.mjs`, `tools/screenshots/apps/_smoke/{Dockerfile,index.html,shots.json,app.env}`

- [ ] **Write `verify-clean.sh <app>`.** It exits 1 if any container, network or volume carries the label, if any image tagged `shots-<app>*` exists, or if any image appears that was not in the baseline file.
- [ ] **Write `run.sh`.**
  - Read `apps/<app>/app.env`: `REPO`, `SLUG`, `PORT`, `HEALTH_PATH`, `MODE=dockerfile|compose`.
  - Clone, save the image baseline, start the app, wait up to `HEALTH_TIMEOUT` for HTTP 200, run `seed.sh` if present, then capture.
  - `trap cleanup EXIT`.
- [ ] **Write `capture.mjs`.** Read `shots.json` entries `{ name, path, viewport, waitFor, actions?, fullPage? }` and save `<out>/<name>.png`. Fail if any PNG is under 15 KB.
- [ ] **Verify with the `_smoke` app** (nginx serving a static page):
  - `run.sh _smoke` exits 0 and writes a PNG to a temp output dir.
  - `verify-clean.sh _smoke` exits 0.
- [ ] **Verify failure cleanup:** run with `FORCE_FAIL=1` (exits after the app is up). The run exits non-zero, and `verify-clean.sh` still exits 0.
- [ ] **Commit:** `feat(tools): container screenshot pipeline with guaranteed cleanup`.

### Task 2: prosecco

- [ ] Dockerfile: `python:3.12-slim`, `pip install -r requerements.txt`, env with `DATABASE_URL=sqlite:////app/prosecco/data/shots.db`, in-memory `RATELIMIT_STORAGE_URL=memory://`, a random `SECRET_KEY`, and `flask --app prosecco/app db upgrade && flask … run --host 0.0.0.0 --port 5000`.
- [ ] `seed.sh`: read the migrations and routes to see how the default admin and devices are created, then log in via the form inside `capture.mjs` actions.
- [ ] `shots.json`: login, admin panel, display (1920×1080).
- [ ] `run.sh prosecco` exits 0, `verify-clean.sh prosecco` exits 0, and each image is reviewed.
- [ ] Commit the app files and images.

### Task 3: loudiction

- [ ] Dockerfile: `eclipse-temurin:25-jdk`, copy the repo, then `./gradlew :server:bootRun` on port 8765 (`HEALTH_TIMEOUT` 1200 s for the first Gradle build).
- [ ] `shots.json`: `/app/` main screen, plus 2–3 screens reached via keyboard/clicks (selectors taken from `ui/` or e2e tests).
- [ ] Run, verify clean, review images (private: no URLs or text that identifies the repo). Commit.

### Task 4: wistoria

- [ ] Compose override keeping only `db`, `redis` and `web`; `.env` with fake values; seed creates a Django superuser and a little fake data via `manage.py shell`.
- [ ] `shots.json`: login, plus the main panel screens (taken from `drf_reports` urls/templates).
- [ ] Expo web: one attempt with a 10-minute budget; skip it on failure and record that.
- [ ] Run, verify clean, review images (private). Commit.

### Task 5: Attach the images to the portfolio

- [ ] Each `.md` gets `cover: ../../assets/projects/<slug>/cover.png` and `gallery: [{ src, alt }]`, with alt text in PT-BR and no URLs.
- [ ] Run `cd site && npm run check && npm test`; it must be green.
- [ ] Commit.

### Task 6: CLI docs (lychee, django-db-portability)

- [ ] Add a "Como usar" section to each `.md`, taken from the README and code of each repo: real commands, real menu options, real settings names.
- [ ] Run `npm test` (green), then commit.

### Task 7: App READMEs

- [ ] In the clone of each of prosecco, wistoria and loudiction, on branch `docs/setup`: add or update a "Setup" section with what Tasks 2–4 needed (versions, env vars, commands, ports, seed, gotchas). Commit locally; do not push.
- [ ] Report the branches and diffs to the user and ask about pushing.
