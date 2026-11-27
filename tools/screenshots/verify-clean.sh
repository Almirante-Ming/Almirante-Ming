#!/usr/bin/env bash
# Usage: verify-clean.sh <app> — exits 1 if run.sh left anything behind.
set -uo pipefail
APP="${1:?usage: verify-clean.sh <app>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
LABEL="portfolio-shots=1"
fail=0
check() { if [ -n "$2" ]; then echo "LEFTOVER $1: $2"; fail=1; fi; }
check containers "$(docker ps -aq --filter "label=$LABEL")"
check networks "$(docker network ls -q --filter "label=$LABEL"; docker network ls -q --filter "name=shots-$APP")"
check volumes "$(docker volume ls -q --filter "label=$LABEL"; docker volume ls -q --filter "label=com.docker.compose.project=shots-$APP")"
check images "$(docker image ls -q "shots-$APP*")"
if [ -f "$HERE/.baseline-$APP" ]; then
  check new-images "$(comm -13 "$HERE/.baseline-$APP" <(docker image ls -q --no-trunc | sort -u))"
fi
[ $fail = 0 ] && echo "clean: nothing left from $APP"
exit $fail
