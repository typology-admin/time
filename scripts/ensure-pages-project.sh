#!/usr/bin/env bash
# Ensure a Cloudflare Pages project exists before deploy (idempotent).
set -euo pipefail

PROJECT="${1:?Usage: ensure-pages-project.sh <project-name>}"

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" || -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]]; then
  echo "[time] CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID required" >&2
  exit 1
fi

LIST_JSON=$(npx wrangler pages project list --json)

# Wrangler 4 prints table-shaped JSON: { "Project Name": "...", ... }
if echo "$LIST_JSON" | jq -e --arg p "${PROJECT}" '
  [.[] | (.["Project Name"] // .name // empty)]
  | index($p) != null
' >/dev/null; then
  echo "Pages project '${PROJECT}' exists."
  exit 0
fi

echo "Pages projects in account:"
echo "$LIST_JSON" | jq -r '.[] | (.["Project Name"] // .name // "unknown")'

echo "Creating '${PROJECT}'…"
set +e
CREATE_OUT=$(npx wrangler pages project create "${PROJECT}" --production-branch=main 2>&1)
CREATE_CODE=$?
set -e

if [[ $CREATE_CODE -eq 0 ]]; then
  echo "Created '${PROJECT}'."
  exit 0
fi

if echo "$CREATE_OUT" | grep -qE 'already exists|8000002'; then
  echo "Pages project '${PROJECT}' already exists (create not needed)."
  exit 0
fi

echo "$CREATE_OUT" >&2
exit "$CREATE_CODE"
