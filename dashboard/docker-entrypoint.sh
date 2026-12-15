#!/bin/sh
# Env: DB_HOST, DB_PORT, RUN_KIMAI_MIGRATIONS=true, RUN_SEEDS=true (opt-in), WAIT_RETRIES, WAIT_SLEEP.
set -eu

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
WAIT_RETRIES="${WAIT_RETRIES:-30}"
WAIT_SLEEP="${WAIT_SLEEP:-2}"

# retry <label> <cmd...>: run cmd up to WAIT_RETRIES times, sleeping between attempts.
retry() {
  label="$1"; shift
  i=1
  until "$@"; do
    if [ "$i" -ge "$WAIT_RETRIES" ]; then
      echo "[entrypoint] ERROR: $label failed after $i attempts" >&2
      exit 1
    fi
    echo "[entrypoint] $label not ready (attempt $i/$WAIT_RETRIES), retrying in ${WAIT_SLEEP}s..."
    i=$((i + 1))
    sleep "$WAIT_SLEEP"
  done
}

echo "[entrypoint] Waiting for database at $DB_HOST:$DB_PORT"
retry "database $DB_HOST:$DB_PORT" nc -z -w 2 "$DB_HOST" "$DB_PORT"

echo "[entrypoint] Running app migrations"
retry "migrate:latest" bun run migrate:latest

if [ "${RUN_KIMAI_MIGRATIONS:-false}" = "true" ]; then
  echo "[entrypoint] Running Kimai migrations"
  retry "migrate:kimai:latest" bun run migrate:kimai:latest
fi

if [ "${RUN_SEEDS:-false}" = "true" ]; then
  echo "[entrypoint] Running seeds"
  bun run seed:run
  if [ "${RUN_KIMAI_MIGRATIONS:-false}" = "true" ]; then
    bun run seed:kimai:run
  fi
fi

echo "[entrypoint] Starting server on ${HOSTNAME:-0.0.0.0}:${PORT:-3000}"
exec bun server.js
