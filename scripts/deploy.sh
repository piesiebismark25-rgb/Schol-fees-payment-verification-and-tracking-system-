#!/usr/bin/env bash
# Builds the site and uploads it to InfinityFree over FTP.
#
#   bash scripts/deploy.sh             build + upload everything (SETUP_TOKEN blanked on the server)
#   bash scripts/deploy.sh --setup     same, but keep SETUP_TOKEN so /setup works (first install / new migrations)
#   bash scripts/deploy.sh --env-only  upload only api/.env (e.g. to switch /setup off again)
#
# Needs: .env.ftp (copy .env.ftp.example) and api/.env.production in the repo root.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BUNDLE="$ROOT/deploy/htdocs"
MODE="full"
KEEP_SETUP_TOKEN=0
for arg in "$@"; do
  case "$arg" in
    --setup) KEEP_SETUP_TOKEN=1 ;;
    --env-only) MODE="env" ;;
    -h|--help) sed -n '2,9p' "$0"; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; exit 1 ;;
  esac
done

# ── Credentials ─────────────────────────────────────────────────────────
if [[ ! -f "$ROOT/.env.ftp" ]]; then
  echo "ERROR: .env.ftp is missing. Copy .env.ftp.example to .env.ftp and fill in the FTP details." >&2
  exit 1
fi
read_var() { grep -E "^$1=" "$ROOT/.env.ftp" | tail -1 | cut -d= -f2- | tr -d '\r'; }
FTP_HOST="$(read_var FTP_HOST)"
FTP_PORT="$(read_var FTP_PORT)"; FTP_PORT="${FTP_PORT:-21}"
FTP_USER="$(read_var FTP_USER)"
FTP_PASS="$(read_var FTP_PASS)"
REMOTE_ROOT="$(read_var FTP_REMOTE_ROOT)"; REMOTE_ROOT="${REMOTE_ROOT:-/htdocs}"
if [[ -z "$FTP_HOST" || -z "$FTP_USER" || -z "$FTP_PASS" ]]; then
  echo "ERROR: FTP_HOST, FTP_USER and FTP_PASS must be set in .env.ftp." >&2
  exit 1
fi
BASE_URL="ftp://$FTP_HOST:$FTP_PORT$REMOTE_ROOT"

# Credentials go to curl through a private temp file, never on the command line.
WORK="$(mktemp -d)"
cleanup() {
  rm -f "$WORK/netrc" "$WORK/upload.cfg" "$WORK"/*.txt
  rmdir "$WORK" 2>/dev/null || true
  # The bundle contains the production .env: never leave it lying around.
  [[ -d "$ROOT/deploy" ]] && rm -r "$ROOT/deploy"
}
trap cleanup EXIT
printf 'machine %s login %s password %s\n' "$FTP_HOST" "$FTP_USER" "$FTP_PASS" > "$WORK/netrc"
chmod 600 "$WORK/netrc"

# InfinityFree's FTP-over-TLS drops data connections on files above ~20 KB (uploads end
# as empty files), so plain FTP is the default. Set FTP_TLS=1 in .env.ftp to try TLS.
TLS_FLAG=()
[[ "$(read_var FTP_TLS)" == "1" ]] && TLS_FLAG=(--ssl-reqd)
CURL=(curl --silent --show-error --netrc-file "$WORK/netrc" "${TLS_FLAG[@]}" --ftp-create-dirs --connect-timeout 30 --max-time 180)

echo "==> Checking FTP login ($FTP_USER@$FTP_HOST)"
if ! "${CURL[@]}" --list-only "$BASE_URL/" > "$WORK/root.txt"; then
  echo "ERROR: could not log in or open $REMOTE_ROOT. Check .env.ftp." >&2
  exit 1
fi

# ── Build ───────────────────────────────────────────────────────────────
if [[ "$MODE" == "full" ]]; then
  bash "$ROOT/scripts/build-deploy.sh"
else
  mkdir -p "$BUNDLE/api"
  cp "$ROOT/api/.env.production" "$BUNDLE/api/.env"
fi

if [[ "$KEEP_SETUP_TOKEN" -eq 0 ]]; then
  sed -i 's/^SETUP_TOKEN=.*/SETUP_TOKEN=/' "$BUNDLE/api/.env"
  echo "==> SETUP_TOKEN blanked in the uploaded .env (/setup is switched off)"
else
  echo "==> SETUP_TOKEN kept: /setup is ON. Run 'bash scripts/deploy.sh --env-only' when finished."
fi

remote_delete() { "${CURL[@]}" --quote "DELE $1" "$BASE_URL/" > /dev/null 2>&1; }
remote_size() { "${CURL[@]}" --head "$BASE_URL/$1" 2>/dev/null | tr -d '\r' | awk 'tolower($1)=="content-length:"{print $2}'; }

# Uploads one file and checks it arrived whole. InfinityFree re-compresses images,
# so for those we only check the file is not empty.
upload_one() {
  local f="$1" expected actual attempt
  expected=$(stat -c %s "$f")
  for attempt in 1 2 3; do
    # Relative path: Windows curl.exe cannot read Git Bash style /c/... paths.
    if "${CURL[@]}" --upload-file "$f" "$BASE_URL/$f" 2>/dev/null; then
      actual=$(remote_size "$f")
      case "$f" in
        *.png|*.jpg|*.jpeg|*.gif|*.webp) [[ -n "$actual" && "$actual" -gt 0 ]] && return 0 ;;
        *) [[ "$actual" == "$expected" ]] && return 0 ;;
      esac
    fi
    # A failed upload can leave an empty file that refuses to be overwritten: delete and retry.
    remote_delete "$REMOTE_ROOT/$f"
    sleep "$attempt"
  done
  return 1
}

# ── Upload (index.html last, so new assets exist before the page uses them) ──
cd "$BUNDLE"
mapfile -t FILES < <(find . -type f ! -path './index.html' | sed 's|^\./||' | sort)
[[ -f index.html ]] && FILES+=("index.html")

echo "==> Uploading ${#FILES[@]} file(s) to $REMOTE_ROOT"
FAILED=()
for f in "${FILES[@]}"; do
  if upload_one "$f"; then
    echo "    ok      $f"
  else
    echo "    FAILED  $f"
    FAILED+=("$f")
  fi
done
if [[ ${#FAILED[@]} -gt 0 ]]; then
  echo "ERROR: ${#FAILED[@]} file(s) did not upload. Run the script again; if it keeps failing, upload them with the File Manager:" >&2
  printf '    %s\n' "${FAILED[@]}" >&2
  exit 1
fi

if [[ "$MODE" == "full" ]]; then
  echo "==> Removing stale files"
  # InfinityFree's placeholder page would otherwise compete with index.html.
  if tr -d '\r' < "$WORK/root.txt" | grep -qx 'index2.html'; then
    remote_delete "$REMOTE_ROOT/index2.html" && echo "    removed index2.html"
  fi
  if "${CURL[@]}" --list-only "$BASE_URL/assets/" > "$WORK/assets.txt" 2>/dev/null; then
    while IFS= read -r remote; do
      remote="${remote%$'\r'}"
      [[ -z "$remote" || "$remote" == "." || "$remote" == ".." ]] && continue
      if [[ ! -f "$BUNDLE/assets/$remote" ]]; then
        remote_delete "$REMOTE_ROOT/assets/$remote" && echo "    removed assets/$remote"
      fi
    done < "$WORK/assets.txt"
  fi
fi

echo "==> Deployed. Check: https://ahafo-nurnising.page.gd/api/health"
