#!/usr/bin/env bash
# Usage: run.sh <app>
# Runs one app in throwaway containers, captures screenshots with Playwright,
# then removes everything it created (containers, networks, volumes, images),
# even when a step fails.
set -euo pipefail

APP="${1:?usage: run.sh <app>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
APPDIR="$HERE/apps/$APP"
[ -f "$APPDIR/app.env" ] || { echo "no $APPDIR/app.env" >&2; exit 2; }

# shellcheck disable=SC1091
source "$APPDIR/app.env"
: "${SLUG:?}" "${PORT:?}" "${MODE:?}"
HEALTH_PATH="${HEALTH_PATH:-/}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-300}"
PLAYWRIGHT_IMAGE="${PLAYWRIGHT_IMAGE:-mcr.microsoft.com/playwright:v1.65.1-noble}"
OUT="${OUT:-$HERE/../../site/src/assets/projects/$SLUG}"

PROJECT="shots-$APP"
NET="$PROJECT-net"
LABEL="portfolio-shots=1"
WORK="$(mktemp -d)"
BASELINE="$WORK/images.before"
docker image ls -q --no-trunc | sort -u > "$BASELINE"
cp "$BASELINE" "$HERE/.baseline-$APP"   # read by verify-clean.sh

cleanup() {
  local code=$?
  echo "[shots] cleanup ($APP, exit $code)"
  if [ "$MODE" = compose ]; then
    (cd "$SRC" 2>/dev/null && docker compose -p "$PROJECT" "${COMPOSE_ARGS[@]}" down -v --remove-orphans --rmi local) >/dev/null 2>&1 || true
  fi
  docker ps -aq --filter "label=$LABEL" | xargs -r docker rm -f >/dev/null 2>&1 || true
  docker network ls -q --filter "label=$LABEL" | xargs -r docker network rm >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
  docker volume ls -q --filter "label=$LABEL" | xargs -r docker volume rm >/dev/null 2>&1 || true
  docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT" | xargs -r docker volume rm >/dev/null 2>&1 || true
  # Every image that did not exist before this run: built app images and pulled bases.
  comm -13 "$BASELINE" <(docker image ls -q --no-trunc | sort -u) | xargs -r docker rmi -f >/dev/null 2>&1 || true
  docker builder prune -af --filter "label=$LABEL" >/dev/null 2>&1 || true
  rm -rf "$WORK"
  exit "$code"
}
trap cleanup EXIT

# 1. Source: an existing checkout ($SRC_DIR) or a fresh shallow clone.
if [ -n "${SRC_DIR:-}" ]; then
  SRC="$WORK/src"; cp -a "$SRC_DIR" "$SRC"
elif [ -n "${REPO:-}" ]; then
  SRC="$WORK/src"; gh repo clone "$REPO" "$SRC" -- -q --depth 1 ${CLONE_SUBMODULES:+--recurse-submodules --shallow-submodules}
else
  SRC="$APPDIR"
fi

docker network create --label "$LABEL" "$NET" >/dev/null

# 2. Start the app. The app container must be reachable on $NET as "web-under-test".
COMPOSE_ARGS=()
if [ "$MODE" = dockerfile ]; then
  docker build --progress=plain --label "$LABEL" --build-context shots="$APPDIR" -t "$PROJECT:latest" -f "$APPDIR/Dockerfile" "$SRC" >/dev/null
  docker run -d --label "$LABEL" --name "$PROJECT-app" --network "$NET" --network-alias web-under-test \
    ${APP_ENV_FILE:+--env-file "$APPDIR/$APP_ENV_FILE"} "$PROJECT:latest" >/dev/null
elif [ "$MODE" = compose ]; then
  cp "$APPDIR"/compose.override.yml "$SRC/compose.shots.yml"
  [ -f "$APPDIR/dot.env" ] && cp "$APPDIR/dot.env" "$SRC/.env"
  COMPOSE_ARGS=(-f "$SRC/${COMPOSE_FILE:-docker-compose.yml}" -f "$SRC/compose.shots.yml")
  (cd "$SRC" && NET="$NET" docker compose -p "$PROJECT" "${COMPOSE_ARGS[@]}" up -d --build ${COMPOSE_SERVICES:-})
else
  echo "unknown MODE=$MODE" >&2; exit 2
fi

# 3. Wait until the app answers 200, probing from inside the network.
echo "[shots] waiting for http://web-under-test:$PORT$HEALTH_PATH (up to ${HEALTH_TIMEOUT}s)"
deadline=$(( $(date +%s) + HEALTH_TIMEOUT ))
until docker run --rm --label "$LABEL" --network "$NET" curlimages/curl:8.11.1 -fsS -o /dev/null "http://web-under-test:$PORT$HEALTH_PATH" 2>/dev/null; do
  [ "$(date +%s)" -lt "$deadline" ] || { echo "[shots] app never became healthy" >&2; docker logs --tail 80 "$PROJECT-app" 2>&1 || (cd "$SRC" && docker compose -p "$PROJECT" "${COMPOSE_ARGS[@]}" logs --tail 80) || true; exit 3; }
  sleep 5
done

[ "${FORCE_FAIL:-0}" = 1 ] && { echo "[shots] FORCE_FAIL set, aborting after startup" >&2; exit 4; }

# 4. Optional seed (runs on the host; gets the names it needs as env).
if [ -x "$APPDIR/seed.sh" ]; then
  PROJECT="$PROJECT" NET="$NET" SRC="$SRC" COMPOSE_ARGS="${COMPOSE_ARGS[*]}" "$APPDIR/seed.sh"
fi

# 5. Capture.
capture() {
  mkdir -p "$OUT"
  docker run --rm --label "$LABEL" --network "$NET" --ipc=host --user "$(id -u):$(id -g)" -e HOME=/tmp \
    -v "$HERE/capture:/capture:ro" -v "$APPDIR/shots.json:/shots.json:ro" -v "$OUT:/out" \
    ${FILES_DIR:+-v "$SRC/$FILES_DIR:/files:ro"} \
    -e BASE_URL="http://web-under-test:$PORT" "$PLAYWRIGHT_IMAGE" \
    sh -c 'mkdir -p /tmp/pw && cd /tmp/pw && npm i --silent --no-save playwright@1.65.1 >/dev/null 2>&1 && cp /capture/capture.mjs . && node capture.mjs /shots.json /out'
}
cap_rc=0
capture || cap_rc=$?

# HOLD=<dir>: keep the app up to iterate on shots.json. `touch <dir>/again` re-runs the
# capture; `rm <dir>/hold` ends the run (and the cleanup still happens).
if [ -n "${HOLD:-}" ]; then
  mkdir -p "$HOLD"; touch "$HOLD/hold"
  echo "[shots] holding; touch $HOLD/again to recapture, rm $HOLD/hold to finish"
  while [ -e "$HOLD/hold" ]; do
    if [ -e "$HOLD/again" ]; then rm -f "$HOLD/again"; cap_rc=0; capture || cap_rc=$?; echo "[shots] recapture exit=$cap_rc"; fi
    sleep 2
  done
fi
echo "[shots] done: $(ls "$OUT" | wc -l) file(s) in $OUT"
exit "$cap_rc"
