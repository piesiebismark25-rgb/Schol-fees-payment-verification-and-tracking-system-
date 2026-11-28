#!/usr/bin/env bash
# Builds deploy/htdocs/ — the exact folder to upload to InfinityFree's htdocs/ over FTP.
#   htdocs/            React build (index.html, assets/, .htaccess)
#   htdocs/api/        PHP API, with api/.env.production installed as api/.env
# Usage (Git Bash, from the repo root):  bash scripts/build-deploy.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/deploy/htdocs"

if [[ ! -f "$ROOT/api/.env.production" ]]; then
  echo "ERROR: api/.env.production is missing. Copy api/.env.example and fill in the production values." >&2
  exit 1
fi
if grep -q 'CHANGE-ME' "$ROOT/api/.env.production"; then
  echo "ERROR: api/.env.production still contains CHANGE-ME placeholders (set APP_URL to your real site address)." >&2
  exit 1
fi

echo "==> Building web app"
(cd "$ROOT/web" && npm run build)

echo "==> Assembling $OUT"
rm -rf "$ROOT/deploy"
mkdir -p "$OUT/api"
cp -r "$ROOT/web/dist/." "$OUT/"

# API: copy everything except local secrets, tests and dev-only seed data.
(cd "$ROOT/api" && tar --exclude='./.env' --exclude='./.env.*' --exclude='./tests' \
    --exclude='./database/seeds' --exclude='./storage/logs/*.log' --exclude='./storage/uploads' -cf - .) | (cd "$OUT/api" && tar -xf -)
cp "$ROOT/api/.env.production" "$OUT/api/.env"

echo "==> Done. Upload the CONTENTS of deploy/htdocs/ into htdocs/ on InfinityFree."
echo "    Then open https://<your-site>/api/health — it should report the database as connected."
