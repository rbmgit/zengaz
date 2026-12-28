#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
node scripts/serve.mjs &
server=$!
trap 'kill "$server"' EXIT
scratch="${TMPDIR:-/tmp}"
if [ -d "E:/Hermes/cache/scratch" ]; then scratch="E:/Hermes/cache/scratch"; fi
folder=$(mktemp -d "$scratch/zengaz-lighthouse.XXXXXX")
mkdir -p evidence/lighthouse
for p in home collections product;do
 url=http://127.0.0.1:8080/
 if [ "$p" = collections ];then url=$url'collections/';fi
 if [ "$p" = product ];then url=$url'product/blue-astronaut/';fi
 node_modules/.bin/lighthouse "$url" --chrome-flags="--no-sandbox --headless --disable-dev-shm-usage --disable-gpu" --only-categories=performance,accessibility,best-practices,seo --output=json --output-path="$folder/$p.json" --quiet
done
cp "$folder"/*.json evidence/lighthouse/
node tests/metrics.cjs "$folder"
rm -rf "$folder"
