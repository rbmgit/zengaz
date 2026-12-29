#!/usr/bin/env bash
# Run as a non-root user on an isolated development machine.
set -euo pipefail
cd "$(dirname "$0")/.."
folder=$(mktemp -d)
bin=${PG_BIN:-$(pg_config --bindir)}
port=${LOCAL_DB_PORT:-5438}
"$bin/initdb" -D "$folder" --locale=C -U postgres -A trust -E UTF8 >/dev/null
"$bin/postgres" -D "$folder" -h 127.0.0.1 -k '' -p "$port" > "$folder/log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true; rm -rf "$folder"' EXIT
sleep 1
kill -0 "$pid" || { cat "$folder/log"; exit 1; }
node tests/db.mjs
