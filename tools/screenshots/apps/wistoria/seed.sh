#!/usr/bin/env bash
# Called by run.sh with PROJECT, SRC and COMPOSE_ARGS in the environment.
set -euo pipefail
cd "$SRC"
# shellcheck disable=SC2086
docker compose -p "$PROJECT" $COMPOSE_ARGS exec -T web python drf_reports/manage.py shell < "$(dirname "$0")/seed.py"
