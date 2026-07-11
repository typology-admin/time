#!/usr/bin/env bash
# Validate Cloudflare deploy credentials and write them to GitHub Actions secrets.
# Usage:
#   CLOUDFLARE_API_TOKEN=… CLOUDFLARE_ACCOUNT_ID=… ./scripts/setup-cloudflare-github-secrets.sh
# Or (prompts for token):
#   CLOUDFLARE_ACCOUNT_ID=… ./scripts/setup-cloudflare-github-secrets.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! command -v gh >/dev/null 2>&1; then
  echo "gh CLI required — install: https://cli.github.com/" >&2
  exit 1
fi

if ! gh auth status >/dev/null 2>&1; then
  echo "gh not authenticated — run: gh auth login" >&2
  exit 1
fi

REPO="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || true)"
if [[ "$REPO" != "typology-admin/time" ]]; then
  echo "Expected repo typology-admin/time; got: ${REPO:-unknown}" >&2
  echo "Run from the timeline repo or: gh repo set-default typology-admin/time" >&2
  exit 1
fi

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  echo "Paste the Cloudflare API Token (shown once at creation; not the Token ID UUID):"
  read -rs CLOUDFLARE_API_TOKEN
  echo
fi

if [[ -z "${CLOUDFLARE_ACCOUNT_ID:-}" ]]; then
  echo "Paste Cloudflare Account ID (Dashboard sidebar → Copy Account ID):"
  read -r CLOUDFLARE_ACCOUNT_ID
fi

export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID

echo "Validating credentials against Cloudflare API…"
node scripts/verify-cloudflare-token.mjs

echo "Writing GitHub Actions secrets for ${REPO}…"
printf '%s' "$CLOUDFLARE_API_TOKEN" | gh secret set CLOUDFLARE_API_TOKEN
printf '%s' "$CLOUDFLARE_ACCOUNT_ID" | gh secret set CLOUDFLARE_ACCOUNT_ID

echo "Secrets updated. Triggering Deploy workflow…"
gh workflow run deploy.yml --ref main

echo
echo "Done. Watch: gh run watch \$(gh run list --workflow=deploy.yml --limit 1 --json databaseId -q '.[0].databaseId')"
