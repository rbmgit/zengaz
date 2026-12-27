#!/usr/bin/env bash
# Run against an isolated copy with no .dev.vars, .env or Supabase bindings.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .dev.vars || -f .env || -n "${SUPABASE_URL:-}" ]]; then echo 'Use a clean, unconfigured test copy.' >&2; exit 2; fi
tmp=$(mktemp -d)
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true
node_modules/.bin/wrangler pages dev dist --port 8189 --ip 127.0.0.1 > "$tmp/log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; wait "$pid" || true; rm -rf "$tmp"' EXIT
base=http://127.0.0.1:8189
for i in {1..45}; do
 if curl --max-time 2 -fs "$base/api/config" >/dev/null; then break; fi
 if ! kill -0 "$pid" 2>/dev/null; then cat "$tmp/log"; exit 1; fi
 sleep 1
done
check(){
 path=$1; code=$2; match=$3
 status=$(curl --max-time 10 -sS -D "$tmp/headers" -o "$tmp/body" -w '%{http_code}' "$base$path")
 echo "$path $status"
 grep -Ei '^(Content-type|X-robots-tag|Cache-control)' "$tmp/headers"
 [[ "$status" == "$code" ]]
 grep -iFq "$match" "$tmp/body" "$tmp/headers"
}
check / 503 'Configuration required'
check /api/config 200 '"configured":false'
check /admin/ 200 'noindex'
check /assets/site.css 200 'must-revalidate'
check /assets/barlow.woff2 200 'max-age=86400'
check /assets/images/reset/18-256.webp 200 'image/webp'
check /robots.txt 200 'Disallow: /'
check /api/admin 405 'noindex'
check /assets/seed.json 404 'noindex'
echo 'PASS unconfigured local Pages runtime'

